import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService, MonedaConfig } from '../services/empresa-config.service';
import { MontoEmpresaDirective } from './monto-empresa.directive';

@Component({
  standalone: true,
  imports: [FormsModule, MontoEmpresaDirective],
  template: `
    <input id="monto" type="text" appMontoEmpresa [(ngModel)]="monto" [disabled]="bloqueado()" />
    <input id="saldo" type="text" appMontoEmpresa permiteNegativo [(ngModel)]="saldo" />
  `,
})
class AnfitrionComponent {
  monto: number | string | null = null;
  saldo: number | null = null;
  bloqueado = signal(false);
}

describe('campo de monto de Empresa', () => {
  const moneda = signal<MonedaConfig>({ monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true });
  let fixture: ComponentFixture<AnfitrionComponent>;
  let anfitrion: AnfitrionComponent;

  const campo = (id = 'monto') => (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#' + id)!;

  /** Deja el texto como si el usuario lo hubiera escrito, con el cursor donde se indique (al final por defecto). */
  const escribir = (texto: string, cursor = texto.length, id = 'monto') => {
    const c = campo(id);
    c.value = texto;
    c.setSelectionRange(cursor, cursor);
    c.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const pegar = (texto: string) => {
    const datos = new DataTransfer();
    datos.setData('text/plain', texto);
    campo().dispatchEvent(new ClipboardEvent('paste', { clipboardData: datos, cancelable: true }));
    fixture.detectChanges();
  };

  const asentar = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    moneda.set({ monedaSel: 'COP', localeSel: 'es-CO', showCents: false, showSymbol: true });
    TestBed.configureTestingModule({
      providers: [{ provide: EmpresaConfigService, useValue: { moneda } }],
    });
    fixture = TestBed.createComponent(AnfitrionComponent);
    anfitrion = fixture.componentInstance;
    await asentar();
  });

  it('pone el separador de miles mientras se escribe y entrega un número', () => {
    escribir('111231');
    expect(campo().value).toBe('111.231');
    expect(anfitrion.monto).toBe(111231);

    escribir('111.2315');
    expect(campo().value).toBe('1.112.315');
    expect(anfitrion.monto).toBe(1112315);
  });

  it('vacío entrega null, como un campo numérico', () => {
    escribir('5');
    escribir('');
    expect(campo().value).toBe('');
    expect(anfitrion.monto).toBeNull();
  });

  it('descarta letras, símbolos y ceros a la izquierda', () => {
    escribir('$ 0012a3');
    expect(campo().value).toBe('123');
    expect(anfitrion.monto).toBe(123);
  });

  it('muestra con formato el valor inicial, llegue como número o como texto', async () => {
    anfitrion.monto = 2500000;
    await asentar();
    expect(campo().value).toBe('2.500.000');

    anfitrion.monto = '450000';
    await asentar();
    expect(campo().value).toBe('450.000');

    anfitrion.monto = '';
    await asentar();
    expect(campo().value).toBe('');
  });

  it('sin centavos ignora la coma decimal', () => {
    escribir('1.500,5');
    expect(campo().value).toBe('15.005');
    expect(anfitrion.monto).toBe(15005);
  });

  it('con centavos acepta hasta dos decimales con el separador del locale', () => {
    moneda.update(m => ({ ...m, showCents: true }));
    escribir('1500,');
    expect(campo().value).toBe('1.500,');
    expect(anfitrion.monto).toBe(1500);

    escribir('1.500,5');
    expect(campo().value).toBe('1.500,5');
    expect(anfitrion.monto).toBe(1500.5);

    escribir('1.500,567');
    expect(campo().value).toBe('1.500,56');
    expect(anfitrion.monto).toBe(1500.56);
  });

  it('usa los separadores del locale de la empresa', () => {
    moneda.update(m => ({ ...m, monedaSel: 'USD', localeSel: 'en-US', showCents: true }));
    escribir('1234567.5');
    expect(campo().value).toBe('1,234,567.5');
    expect(anfitrion.monto).toBe(1234567.5);
  });

  it('conserva los decimales de un valor guardado aunque la empresa no muestre centavos', async () => {
    anfitrion.monto = 1500.5;
    await asentar();
    expect(campo().value).toBe('1.500,5');

    escribir('1.500,55');
    expect(anfitrion.monto).toBe(1500.55);
  });

  it('al salir del campo completa los centavos y quita la coma suelta', () => {
    moneda.update(m => ({ ...m, showCents: true }));
    escribir('1.500,5');
    campo().dispatchEvent(new Event('blur'));
    expect(campo().value).toBe('1.500,50');

    escribir('1.500,');
    campo().dispatchEvent(new Event('blur'));
    expect(campo().value).toBe('1.500');
  });

  it('entiende un texto pegado con separadores de otro formato', () => {
    pegar('$ 1.234.567');
    expect(campo().value).toBe('1.234.567');
    expect(anfitrion.monto).toBe(1234567);

    pegar('1,234,567.89');
    expect(campo().value).toBe('1.234.568');
    expect(anfitrion.monto).toBe(1234568);

    moneda.update(m => ({ ...m, showCents: true }));
    pegar('1,234,567.89');
    expect(campo().value).toBe('1.234.567,89');
    expect(anfitrion.monto).toBe(1234567.89);

    pegar('1234,5');
    expect(anfitrion.monto).toBe(1234.5);
  });

  it('un pegado sin números no cambia el campo', () => {
    escribir('800');
    pegar('sin cifras');
    expect(campo().value).toBe('800');
    expect(anfitrion.monto).toBe(800);
  });

  it('mantiene el cursor junto a la cifra que se acaba de escribir', () => {
    // "1.234" con un 9 escrito entre el 1 y el 2: el texto bruto es "19.234" con el cursor tras el 9.
    escribir('19.234', 2);
    expect(campo().value).toBe('19.234');
    expect(campo().selectionStart).toBe(2);

    // "123.456" con un 9 escrito tras el 3: "1239.456", cursor en 4; con formato queda "1.239.456".
    escribir('1239.456', 4);
    expect(campo().value).toBe('1.239.456');
    expect(campo().selectionStart).toBe(5);
  });

  it('solo acepta negativos donde se permite', () => {
    escribir('-500');
    expect(campo().value).toBe('500');
    expect(anfitrion.monto).toBe(500);

    escribir('-2500', 5, 'saldo');
    expect(campo('saldo').value).toBe('-2.500');
    expect(anfitrion.saldo).toBe(-2500);
  });

  it('acepta el signo aunque se escriba detrás de un cero inicial', () => {
    escribir('0-', 2, 'saldo');
    expect(campo('saldo').value).toBe('-0');
    escribir('-01500', 6, 'saldo');
    expect(campo('saldo').value).toBe('-1.500');
    expect(anfitrion.saldo).toBe(-1500);
  });

  it('al enfocar selecciona el contenido, para que lo primero que se teclee lo reemplace', async () => {
    anfitrion.monto = 0;
    await asentar();
    campo().focus();
    campo().dispatchEvent(new Event('focus'));
    await new Promise(r => setTimeout(r));
    expect(campo().selectionStart).toBe(0);
    expect(campo().selectionEnd).toBe(campo().value.length);
  });

  it('limita la parte entera a 15 cifras', () => {
    escribir('1234567890123456789');
    expect(anfitrion.monto).toBe(123456789012345);
  });

  it('pide teclado numérico, y decimal cuando hay centavos', () => {
    expect(campo().getAttribute('inputmode')).toBe('numeric');
    moneda.update(m => ({ ...m, showCents: true }));
    fixture.detectChanges();
    expect(campo().getAttribute('inputmode')).toBe('decimal');
  });

  it('se deshabilita con el formulario', async () => {
    anfitrion.bloqueado.set(true);
    await asentar();
    expect(campo().disabled).toBeTrue();
  });
});
