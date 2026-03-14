import { Directive, ElementRef, HostListener, Input, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { formatearNumero } from '../utils/format.util';

/**
 * Directiva que formatea inputs monetarios con separadores de miles (es-CO).
 *
 * - En foco: muestra el numero crudo para edicion (ej: 1000000)
 * - Sin foco: muestra el numero formateado (ej: 1.000.000)
 * - Parsea la entrada eliminando separadores y clampea al rango [minValue, maxValue]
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
export class CurrencyInputDirective implements ControlValueAccessor {
  @Input() maxValue = 999_999_999;
  @Input() minValue = 0;

  private el = inject(ElementRef<HTMLInputElement>).nativeElement;
  private focused = false;
  private currentValue = 0;

  private onChange: (value: number) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: number): void {
    this.currentValue = value ?? 0;
    if (!this.focused) {
      this.el.value = this.currentValue ? formatearNumero(this.currentValue) : '';
    }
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

  @HostListener('focus')
  onFocus(): void {
    this.focused = true;
    this.el.value = this.currentValue ? String(this.currentValue) : '';
    setTimeout(() => this.el.select());
  }

  @HostListener('blur')
  onBlur(): void {
    this.focused = false;
    const parsed = this.parse(this.el.value);
    this.currentValue = parsed;
    this.el.value = parsed ? formatearNumero(parsed) : '';
    this.onChange(parsed);
    this.onTouched();
  }

  @HostListener('input')
  onInput(): void {
    const raw = this.el.value.replace(/\./g, '').replace(/,/g, '');
    const parsed = this.parse(raw);
    this.currentValue = parsed;
    this.onChange(parsed);
  }

  private parse(value: string): number {
    const cleaned = value.replace(/\./g, '').replace(/,/g, '.').trim();
    const num = parseFloat(cleaned);
    if (isNaN(num)) return 0;
    const abs = Math.floor(Math.abs(num));
    return Math.min(Math.max(abs, this.minValue), this.maxValue);
  }
}
