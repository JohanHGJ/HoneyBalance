import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: '[appNumbersOnly]',
  standalone: true
})
export class NumbersOnlyDirective {
  // Teclas permitidas: números, navegación, edición y decimales
  private allowedKeys = [
    'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'Home', 'End',
    '.', ',', '-'
  ];

  constructor(private el: ElementRef<HTMLInputElement>) {}

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    // Permitir combinaciones con Ctrl/Cmd (copiar, pegar, seleccionar todo)
    if (event.ctrlKey || event.metaKey) {
      return;
    }

    // Permitir teclas especiales
    if (this.allowedKeys.includes(event.key)) {
      // Solo permitir un punto decimal
      if ((event.key === '.' || event.key === ',') && this.el.nativeElement.value.includes('.')) {
        event.preventDefault();
        return;
      }
      // Solo permitir signo negativo al inicio
      if (event.key === '-') {
        const selectionStart = this.el.nativeElement.selectionStart;
        if (selectionStart !== 0 || this.el.nativeElement.value.includes('-')) {
          event.preventDefault();
          return;
        }
      }
      return;
    }

    // Permitir solo números (0-9)
    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    const pastedText = event.clipboardData?.getData('text') || '';
    // Solo permitir pegar si el contenido es numérico (permite decimales y negativos)
    if (!/^-?\d*\.?\d*$/.test(pastedText)) {
      event.preventDefault();
    }
  }

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    // Reemplazar comas por puntos para decimales
    let value = input.value.replace(',', '.');
    // Eliminar caracteres no válidos que puedan haber pasado
    value = value.replace(/[^0-9.\-]/g, '');
    // Asegurar solo un punto decimal
    const parts = value.split('.');
    if (parts.length > 2) {
      value = parts[0] + '.' + parts.slice(1).join('');
    }
    // Asegurar que el signo negativo solo esté al inicio
    if (value.indexOf('-') > 0) {
      value = value.replace(/-/g, '');
    }
    if (input.value !== value) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}
