import { Directive, ElementRef, HostListener, Input, OnDestroy, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ConfiguracionesUsuarioService } from '../../../core/services/configuraciones-usuario.service';
import { CodigoMoneda, formatearNumero, separadorMilesPorMoneda } from '../utils/format.util';

const MAX_15_DIGITS = 999_999_999_999_999; // 15 dígitos máximo

/**
 * Directiva que formatea inputs monetarios con separadores de miles en vivo,
 * usando el separador correspondiente a la moneda activa del usuario
 * (configurada en Ajustes: COP/USD/EUR).
 *
 * - En cada pulsación: reformatea el valor visible insertando los separadores
 *   de miles a medida que el usuario escribe, preservando la posición del cursor.
 * - Sin foco: muestra el numero formateado (ej: 1.000.000)
 * - Parsea la entrada eliminando separadores y clampea al rango [minValue, maxValue]
 * - Muestra mensaje de error automático cuando se alcanza el límite de 15 dígitos
 *
 * Uso: `<input type="text" inputmode="numeric" appCurrencyInput [maxValue]="999999999">`
 */
@Directive({
  selector: 'input[appCurrencyInput]',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CurrencyInputDirective),
      multi: true,
    },
  ],
})
export class CurrencyInputDirective implements ControlValueAccessor, OnDestroy {
  @Input() maxValue = MAX_15_DIGITS;
  @Input() minValue = 0;

  private el = inject(ElementRef<HTMLInputElement>).nativeElement;
  private configService = inject(ConfiguracionesUsuarioService);
  private currentValue = 0;
  private errorEl: HTMLSpanElement | null = null;

  private onChange: (value: number) => void = () => {};
  private onTouched: () => void = () => {};

  private get moneda(): CodigoMoneda {
    const moneda = this.configService.obtenerConfiguracionCombinada()?.moneda;
    return moneda === 'USD' || moneda === 'EUR' ? moneda : 'COP';
  }

  writeValue(value: number): void {
    this.currentValue = value ?? 0;
    this.el.value = this.currentValue ? formatearNumero(this.currentValue, this.moneda) : '';
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.el.disabled = isDisabled;
  }

  ngOnDestroy(): void {
    this.removeErrorEl();
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (
      event.ctrlKey || event.metaKey || event.altKey ||
      ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Home', 'End'].includes(event.key)
    ) return;
    if (/^\d$/.test(event.key) && this.countDigits(this.el.value) >= 15) {
      event.preventDefault();
    }
  }

  @HostListener('focus')
  onFocus(): void {
    setTimeout(() => this.el.select());
  }

  @HostListener('blur')
  onBlur(): void {
    const separador = separadorMilesPorMoneda(this.moneda);
    const parsed = this.parse(this.el.value, separador);
    this.currentValue = parsed;
    this.el.value = parsed ? formatearNumero(parsed, this.moneda) : '';
    this.onChange(parsed);
    this.onTouched();
    this.updateErrorState(parsed);
  }

  @HostListener('input')
  onInput(): void {
    const separador = separadorMilesPorMoneda(this.moneda);
    const cursorPos = this.el.selectionStart ?? this.el.value.length;
    const digitsBeforeCursor = this.countDigits(this.el.value.slice(0, cursorPos));

    const parsed = this.parse(this.el.value, separador);
    this.currentValue = parsed;
    this.onChange(parsed);

    const formatted = parsed ? formatearNumero(parsed, this.moneda) : '';
    this.el.value = formatted;

    const newCursorPos = this.cursorPosForDigitCount(formatted, digitsBeforeCursor);
    this.el.setSelectionRange(newCursorPos, newCursorPos);

    this.updateErrorState(parsed);
  }

  private updateErrorState(value: number): void {
    const atMax = value >= this.maxValue;
    this.el.classList.toggle('entorno-input--error', atMax);
    if (atMax) {
      this.ensureErrorEl();
    } else {
      this.removeErrorEl();
    }
  }

  private ensureErrorEl(): void {
    if (this.errorEl) return;
    const span = document.createElement('span');
    span.className = 'entorno-field-error';
    span.innerHTML = '<span class="entorno-field-error-dot"></span>Máximo 15 dígitos permitidos';
    this.el.parentNode?.insertBefore(span, this.el.nextSibling);
    this.errorEl = span;
  }

  private removeErrorEl(): void {
    if (this.errorEl) {
      this.errorEl.remove();
      this.errorEl = null;
    }
  }

  private countDigits(value: string): number {
    return (value.match(/\d/g) ?? []).length;
  }

  private cursorPosForDigitCount(formatted: string, digitCount: number): number {
    if (digitCount <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) {
        seen++;
        if (seen === digitCount) return i + 1;
      }
    }
    return formatted.length;
  }

  private parse(value: string, separadorMiles = '.'): number {
    const sinSeparadorMiles = value.split(separadorMiles).join('');
    const cleaned = sinSeparadorMiles.replace(/,/g, '.').trim();
    const num = parseFloat(cleaned.replace(/[^\d.-]/g, ''));
    if (isNaN(num)) return 0;
    const abs = Math.floor(Math.abs(num));
    return Math.min(Math.max(abs, this.minValue), this.maxValue);
  }
}
