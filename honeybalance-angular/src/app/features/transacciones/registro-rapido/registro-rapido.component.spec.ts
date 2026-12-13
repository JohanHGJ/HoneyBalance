import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';

import { TransaccionResponseDto } from '../../../core/models/api-models';
import { UserPreferencesService } from '../../../core/services/user-preferences.service';
import { ColaMovimientosService } from '../services/cola-movimientos.service';
import { TransaccionesStoreService } from '../services/transacciones-store.service';
import { MovimientoInterpretado } from './interpretar-frase';
import { RegistroRapidoComponent } from './registro-rapido.component';

class DictadoFalso {
  static ultimo: DictadoFalso;
  lang = '';
  interimResults = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  start = jasmine.createSpy('start');
  abort = jasmine.createSpy('abort');
  stop = jasmine.createSpy('stop').and.callFake(() => this.onend?.());
  constructor() {
    DictadoFalso.ultimo = this;
  }
}

const ventana = window as unknown as Record<string, unknown>;
const movimiento = (nombre: string, categoria: string) => ({ nombre, categoria }) as TransaccionResponseDto;

describe('RegistroRapidoComponent', () => {
  let fixture: ComponentFixture<RegistroRapidoComponent>;
  let transacciones: ReturnType<typeof signal<TransaccionResponseDto[]>>;
  let operaciones: ReturnType<typeof signal<{ tipo: string }[]>>;
  let emitidos: MovimientoInterpretado[];
  const nativos = { SpeechRecognition: ventana['SpeechRecognition'], webkitSpeechRecognition: ventana['webkitSpeechRecognition'] };

  const crear = (conDictado: boolean, parametros: Record<string, string> = {}) => {
    ventana['SpeechRecognition'] = undefined;
    ventana['webkitSpeechRecognition'] = conDictado ? DictadoFalso : undefined;
    transacciones = signal<TransaccionResponseDto[]>([]);
    operaciones = signal<{ tipo: string }[]>([]);
    TestBed.configureTestingModule({
      imports: [RegistroRapidoComponent],
      providers: [
        { provide: TransaccionesStoreService, useValue: { transacciones } },
        { provide: ColaMovimientosService, useValue: { operaciones } },
        { provide: UserPreferencesService, useValue: { formatCurrency: (n: number) => '$' + n.toLocaleString('es-CO') } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(parametros) } } },
      ],
    });
    fixture = TestBed.createComponent(RegistroRapidoComponent);
    emitidos = [];
    fixture.componentInstance.revisar.subscribe((m) => emitidos.push(m));
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  };

  const el = (): HTMLElement => fixture.nativeElement;
  const campo = () => el().querySelector<HTMLInputElement>('.rr-campo')!;
  const fichas = () => Array.from(el().querySelectorAll('.rr-ficha'), (f) => f.textContent!.trim());
  const escribir = (texto: string) => {
    campo().value = texto;
    campo().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const pulsar = (selector: string, texto = '') => {
    Array.from(el().querySelectorAll<HTMLElement>(selector)).find((b) => b.textContent!.includes(texto))!.click();
    fixture.detectChanges();
  };

  afterEach(() => {
    fixture.nativeElement.remove();
    Object.assign(ventana, nativos);
  });

  it('en reposo solo muestra el campo, con la guía para escribir o dictar', () => {
    crear(false);
    expect(campo().placeholder).toBe('Escribe o dicta: "almuerzo 25 mil ayer"');
    expect(campo().getAttribute('enterkeyhint')).toBe('done');
    expect(el().querySelector('.rr-vista')).toBeNull();
  });

  it('muestra en fichas lo entendido y lo entrega para revisarlo, sin guardarlo', () => {
    crear(false);
    escribir('almuerzo 25 mil ayer en El Corral');
    expect(fichas()).toEqual(['Gasto', '$25.000', 'Almuerzo en El Corral', 'Alimentación', 'Ayer']);

    campo().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(emitidos.length).toBe(1);
    expect(emitidos[0]).toEqual(jasmine.objectContaining({ tipo: 'gasto', monto: 25000, nombre: 'Almuerzo en El Corral', categoria: 'Alimentación' }));
    expect(campo().value).toBe('almuerzo 25 mil ayer en El Corral');
  });

  it('con una cifra suelta ofrece las dos lecturas y entrega la elegida', () => {
    crear(false);
    escribir('almuerzo 25');
    expect(el().querySelector('.rr-pregunta')!.textContent).toBe('¿25 mil o 25 pesos?');
    const opciones = () => Array.from(el().querySelectorAll('button.rr-ficha--monto'), (b) => `${b.textContent!.trim()}:${b.getAttribute('aria-pressed')}`);
    expect(opciones()).toEqual(['$25.000:true', '$25:false']);

    pulsar('button.rr-ficha--monto:last-of-type');
    expect(opciones()).toEqual(['$25.000:false', '$25:true']);
    pulsar('.rr-revisar');
    expect(emitidos[0].monto).toBe(25);
  });

  it('no pregunta cuando el monto es inequívoco y pide el monto cuando falta', () => {
    crear(false);
    escribir('almuerzo 25.000');
    expect(el().querySelector('.rr-pregunta')).toBeNull();
    escribir('cine');
    expect(fichas()).toContain('¿Cuánto fue?');
  });

  it('la ficha de tipo alterna entre gasto e ingreso y se conserva al seguir escribiendo', () => {
    crear(false);
    escribir('taxi 12 mil');
    pulsar('.rr-ficha--tipo');
    escribir('taxi 12 mil ayer');
    expect(fichas()[0]).toBe('Ingreso');
    pulsar('.rr-revisar');
    expect(emitidos[0].tipo).toBe('ingreso');
  });

  it('toma la categoría de un movimiento anterior con el mismo nombre', () => {
    crear(false);
    transacciones.set([movimiento('Computador', 'Educación')]);
    escribir('dos palos del computador');
    expect(fichas()).toContain('Educación');
  });

  it('se limpia solo cuando el movimiento revisado se guardó', () => {
    crear(false);
    escribir('taxi 12 mil');
    transacciones.set([movimiento('Otro', 'Salud')]);
    fixture.detectChanges();
    expect(campo().value).toBe('taxi 12 mil');

    pulsar('.rr-revisar');
    fixture.detectChanges();
    expect(campo().value).toBe('taxi 12 mil');

    operaciones.set([{ tipo: 'crear' }]);
    fixture.detectChanges();
    expect(campo().value).toBe('');
    expect(el().querySelector('.rr-vista')).toBeNull();
  });

  it('enfoca el campo cuando se entra desde el acceso directo', () => {
    crear(false, { rapido: '1' });
    expect(document.activeElement).toBe(campo());
  });

  it('sin reconocimiento de voz en el navegador no dibuja el micrófono', () => {
    crear(false);
    expect(el().querySelector('.rr-microfono')).toBeNull();
  });

  it('dicta en es-CO, muestra los resultados parciales y se detiene al tocar otra vez', () => {
    crear(true);
    const microfono = el().querySelector<HTMLButtonElement>('.rr-microfono')!;
    expect(microfono.getAttribute('aria-label')).toBe('Dictar un movimiento');
    expect(microfono.getAttribute('aria-pressed')).toBe('false');

    pulsar('.rr-microfono');
    const dictado = DictadoFalso.ultimo;
    expect(dictado.lang).toBe('es-CO');
    expect(dictado.interimResults).toBeTrue();
    expect(dictado.start).toHaveBeenCalled();
    expect(microfono.getAttribute('aria-pressed')).toBe('true');
    expect(el().querySelector('.rr-aviso')!.textContent).toBe('Escuchando…');

    dictado.onresult!({ results: [[{ transcript: 'uber 18 mil' }]] });
    fixture.detectChanges();
    expect(campo().value).toBe('uber 18 mil');
    expect(fichas()).toContain('$18.000');

    pulsar('.rr-microfono');
    expect(dictado.stop).toHaveBeenCalled();
    expect(microfono.getAttribute('aria-pressed')).toBe('false');
    expect(el().querySelector('.rr-aviso')!.textContent).toBe('');
  });

  it('explica cada fallo del dictado sin bloquear el campo', () => {
    crear(true);
    const avisos: Record<string, string> = {
      'not-allowed': 'No tenemos permiso para usar el micrófono. Puedes escribir la frase o dictarla con el teclado.',
      network: 'El dictado necesita conexión. Escribe la frase o usa el micrófono del teclado.',
      'no-speech': 'No te escuché. Inténtalo otra vez.',
    };
    for (const [error, texto] of Object.entries(avisos)) {
      pulsar('.rr-microfono');
      DictadoFalso.ultimo.onerror!({ error });
      DictadoFalso.ultimo.onend!();
      fixture.detectChanges();
      expect(el().querySelector('.rr-aviso')!.textContent).withContext(error).toBe(texto);
      expect(campo().disabled).toBeFalse();
    }
    escribir('taxi 12 mil');
    expect(el().querySelector('.rr-aviso')!.textContent).toBe('');
  });
});
