import { Directive, ElementRef, booleanAttribute, computed, forwardRef, inject, input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { EmpresaConfigService } from '../services/empresa-config.service';

const MAX_ENTEROS = 15;
const MAX_DECIMALES = 2;

interface Separadores {
  grupo: string;
  decimal: string;
}

interface Partes {
  negativo: boolean;
  enteros: string;
  /** null: no se ha escrito el separador decimal; '': se escribió y aún no hay cifras detrás. */
  fraccion: string | null;
}

function separadoresDe(locale: string): Separadores {
  let partes: Intl.NumberFormatPart[];
  try {
    partes = new Intl.NumberFormat(locale).formatToParts(1234567.5);
  } catch {
    partes = new Intl.NumberFormat('es-CO').formatToParts(1234567.5);
  }
  return {
    grupo: partes.find(p => p.type === 'group')?.value ?? '.',
    decimal: partes.find(p => p.type === 'decimal')?.value ?? ',',
  };
}

function leer(texto: string, sep: Separadores, decimales: number, permiteNegativo: boolean): Partes {
  let enteros = '';
  let fraccion: string | null = null;
  for (const c of texto) {
    if (c >= '0' && c <= '9') {
      if (fraccion === null) enteros += c;
      else if (fraccion.length < decimales) fraccion += c;
    } else if (c === sep.decimal && decimales > 0 && fraccion === null) {
      fraccion = '';
    }
  }
  return {
    negativo: permiteNegativo && texto.includes('-'),
    enteros: enteros.replace(/^0+(?=\d)/, '').slice(0, MAX_ENTEROS),
    fraccion,
  };
}

function mostrar(p: Partes, sep: Separadores): string {
  const enteros = (p.enteros || (p.fraccion !== null ? '0' : '')).replace(/\B(?=(\d{3})+(?!\d))/g, sep.grupo);
  return (p.negativo ? '-' : '') + enteros + (p.fraccion !== null ? sep.decimal + p.fraccion : '');
}

function valorDe(p: Partes): number | null {
  if (!p.enteros && !p.fraccion) return null;
  const n = Number(`${p.enteros || '0'}.${p.fraccion || '0'}`);
  return p.negativo && n !== 0 ? -n : n;
}

function partesDe(n: number): Partes {
  const [enteros, fraccion] = Math.abs(n).toFixed(MAX_DECIMALES).split('.');
  const sinCeros = fraccion.replace(/0+$/, '');
  return { negativo: n < 0, enteros, fraccion: sinCeros || null };
}

/**
 * Número de un texto pegado, venga con el formato que venga: si trae punto y coma, el último es el
 * decimal; con uno solo, es decimal salvo que agrupe de a tres cifras y el locale lo use para miles.
 */
function numeroPegado(texto: string, sep: Separadores): number | null {
  const limpio = texto.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(limpio)) return null;
  const cuerpo = limpio.replace(/-/g, '');
  const punto = cuerpo.lastIndexOf('.');
  const coma = cuerpo.lastIndexOf(',');
  let decimal: string | null = null;
  if (punto >= 0 && coma >= 0) {
    decimal = punto > coma ? '.' : ',';
  } else if (punto >= 0 || coma >= 0) {
    const unico = punto >= 0 ? '.' : ',';
    const veces = cuerpo.split(unico).length - 1;
    const cifrasDetras = cuerpo.length - cuerpo.lastIndexOf(unico) - 1;
    if (veces === 1 && (cifrasDetras !== 3 || unico === sep.decimal)) decimal = unico;
  }
  const corte = decimal ? cuerpo.lastIndexOf(decimal) : cuerpo.length;
  const enteros = cuerpo.slice(0, corte).replace(/\D/g, '');
  const fraccion = cuerpo.slice(corte).replace(/\D/g, '');
  const n = Number(`${enteros || '0'}.${fraccion || '0'}`);
  return limpio.startsWith('-') ? -n : n;
}

/**
 * Campo de dinero de Empresa: muestra el separador de miles del locale de la empresa mientras se
 * escribe y entrega al formulario un número, o null si está vacío, igual que un `type="number"`.
 *
 * Uso: `<input type="text" appMontoEmpresa [(ngModel)]="monto" />`
 */
@Directive({
  selector: 'input[appMontoEmpresa]',
  standalone: true,
  host: {
    '[attr.inputmode]': 'teclado()',
    autocomplete: 'off',
    '(focus)': 'alEnfocar()',
    '(input)': 'alEscribir()',
    '(blur)': 'alSalir()',
    '(paste)': 'alPegar($event)',
  },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MontoEmpresaDirective), multi: true }],
})
export class MontoEmpresaDirective implements ControlValueAccessor {
  /** Los saldos pueden ser negativos; los montos de un registro, no. */
  readonly permiteNegativo = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly cfg = inject(EmpresaConfigService);
  /** Un valor guardado con centavos los conserva aunque la empresa no los muestre. */
  private conservaFraccion = false;

  protected readonly teclado = computed(() => (this.cfg.moneda().showCents ? 'decimal' : 'numeric'));

  private onChange: (valor: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  private get separadores(): Separadores {
    return separadoresDe(this.cfg.moneda().localeSel);
  }

  private get decimales(): number {
    return this.cfg.moneda().showCents || this.conservaFraccion ? MAX_DECIMALES : 0;
  }

  writeValue(valor: number | string | null | undefined): void {
    const n = typeof valor === 'string' ? (valor.trim() === '' ? null : Number(valor)) : valor;
    if (n == null || !Number.isFinite(n)) {
      this.conservaFraccion = false;
      this.el.value = '';
      return;
    }
    this.conservaFraccion = !Number.isInteger(n);
    this.el.value = mostrar(this.conCentavos(partesDe(n)), this.separadores);
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.el.disabled = deshabilitado;
  }

  /** Lo primero que se teclee reemplaza el valor: un campo que arranca en 0 no deja cifras sueltas delante. */
  protected alEnfocar(): void {
    setTimeout(() => {
      if (document.activeElement === this.el) this.el.select();
    });
  }

  protected alEscribir(): void {
    const sep = this.separadores;
    const cursor = this.el.selectionStart ?? this.el.value.length;
    const antes = this.significativos(this.el.value.slice(0, cursor), sep);

    const partes = leer(this.el.value, sep, this.decimales, this.permiteNegativo());
    const texto = mostrar(partes, sep);
    this.el.value = texto;

    const posicion = this.posicionTras(texto, antes, sep);
    this.el.setSelectionRange(posicion, posicion);
    this.onChange(valorDe(partes));
  }

  protected alSalir(): void {
    const sep = this.separadores;
    const partes = leer(this.el.value, sep, this.decimales, this.permiteNegativo());
    if (partes.fraccion === '') partes.fraccion = null;
    this.el.value = partes.enteros || partes.fraccion ? mostrar(this.conCentavos(partes), sep) : '';
    this.onTouched();
  }

  protected alPegar(evento: ClipboardEvent): void {
    const pegado = evento.clipboardData?.getData('text');
    if (pegado == null) return;
    evento.preventDefault();
    const sep = this.separadores;
    let n = numeroPegado(pegado, sep);
    if (n === null) return;
    if (!this.permiteNegativo()) n = Math.abs(n);
    const factor = 10 ** this.decimales;
    n = Math.round(n * factor) / factor;

    this.el.value = mostrar(this.conCentavos(partesDe(n)), sep);
    this.alEscribir();
  }

  private conCentavos(p: Partes): Partes {
    return p.fraccion && this.cfg.moneda().showCents ? { ...p, fraccion: p.fraccion.padEnd(MAX_DECIMALES, '0') } : p;
  }

  /** Cifras, separador decimal y signo: lo que sobrevive al formateo y sirve para reubicar el cursor. */
  private significativos(texto: string, sep: Separadores): number {
    let total = 0;
    for (const c of texto) if (this.esSignificativo(c, sep)) total++;
    return total;
  }

  private posicionTras(texto: string, cuenta: number, sep: Separadores): number {
    if (cuenta <= 0) return 0;
    let vistos = 0;
    for (let i = 0; i < texto.length; i++) {
      if (this.esSignificativo(texto[i], sep) && ++vistos === cuenta) return i + 1;
    }
    return texto.length;
  }

  private esSignificativo(c: string, sep: Separadores): boolean {
    return (c >= '0' && c <= '9') || (c === sep.decimal && this.decimales > 0) || (c === '-' && this.permiteNegativo());
  }
}
