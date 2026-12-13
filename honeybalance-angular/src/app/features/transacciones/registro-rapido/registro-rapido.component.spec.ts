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
    sessionStorage.removeItem('hb-sin-dictado');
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

  it('sin gastos repetidos no dibuja fichas de frecuentes', () => {
    crear(false);
    transacciones.set([movimiento('Taxi', 'Transporte'), movimiento('Taxi', 'Transporte')]);
    fixture.detectChanges();
    expect(el().querySelector('.rr-frecuentes')).toBeNull();
  });

  it('ofrece los gastos frecuentes y al tocar uno lo entrega para revisarlo con la fecha de hoy', () => {
    crear(false);
    const almuerzo = (transaccionId: number, monto: number) =>
      ({ transaccionId, nombre: 'Almuerzo', monto, tipo: 'gasto', categoria: 'Alimentación', fecha: `2026-11-0${transaccionId}` }) as TransaccionResponseDto;
    transacciones.set([almuerzo(1, 15000), almuerzo(2, 16000), almuerzo(3, 18000)]);
    fixture.detectChanges();
    expect(Array.from(el().querySelectorAll('.rr-frecuente'), (f) => f.getAttribute('aria-label'))).toEqual(['Repetir Almuerzo, $18.000']);

    pulsar('.rr-frecuente');
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    expect(emitidos).toEqual([{ nombre: 'Almuerzo', monto: 18000, tipo: 'gasto', categoria: 'Alimentación', fecha, dudas: [] }]);

    escribir('taxi 12 mil');
    expect(el().querySelector('.rr-frecuentes')).toBeNull();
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

  const microfono = () => el().querySelector<HTMLButtonElement>('.rr-microfono');
  const aviso = () => el().querySelector('.rr-aviso')!.textContent;
  const oye = (transcript: string) => {
    DictadoFalso.ultimo.onresult!({ results: [[{ transcript }]] });
    fixture.detectChanges();
  };
  const termina = (dictado = DictadoFalso.ultimo) => {
    dictado.onend!();
    fixture.detectChanges();
  };
  const falla = (error: string) => {
    DictadoFalso.ultimo.onerror!({ error });
    fixture.detectChanges();
  };

  it('dicta en es-CO, muestra los resultados parciales y se detiene al tocar otra vez', () => {
    crear(true);
    expect(microfono()!.getAttribute('aria-label')).toBe('Dictar un movimiento');
    expect(microfono()!.getAttribute('aria-pressed')).toBe('false');

    pulsar('.rr-microfono');
    const dictado = DictadoFalso.ultimo;
    expect(dictado.lang).toBe('es-CO');
    expect(dictado.interimResults).toBeTrue();
    expect(dictado.start).toHaveBeenCalled();
    expect(microfono()!.getAttribute('aria-pressed')).toBe('true');
    expect(microfono()!.getAttribute('aria-label')).toBe('Detener dictado');
    expect(microfono()!.title).toBe('Detener dictado');
    expect(aviso()).toBe('Escuchando…');

    oye('uber 18 mil');
    expect(campo().value).toBe('uber 18 mil');
    expect(fichas()).toContain('$18.000');

    pulsar('.rr-microfono');
    expect(dictado.stop).toHaveBeenCalled();
    expect(DictadoFalso.ultimo).toBe(dictado);
    expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
    expect(microfono()!.getAttribute('aria-label')).toBe('Dictar un movimiento');
    expect(aviso()).toBe('');
  });

  it('tras una pausa sigue escuchando y añade lo nuevo a lo ya dictado, sin repetirlo', () => {
    crear(true);
    pulsar('.rr-microfono');
    const primera = DictadoFalso.ultimo;
    oye('almuerzo 25');
    oye('almuerzo 25 mil');
    termina();

    const segunda = DictadoFalso.ultimo;
    expect(segunda).not.toBe(primera);
    expect(segunda.start).toHaveBeenCalled();
    expect(microfono()!.getAttribute('aria-pressed')).toBe('true');
    expect(aviso()).toBe('Escuchando…');
    expect(campo().value).toBe('almuerzo 25 mil');

    oye('ayer');
    expect(campo().value).toBe('almuerzo 25 mil ayer');
    oye('ayer en El Corral');
    expect(campo().value).toBe('almuerzo 25 mil ayer en El Corral');

    pulsar('.rr-revisar');
    expect(segunda.stop).toHaveBeenCalled();
    expect(DictadoFalso.ultimo).toBe(segunda);
    expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
    expect(emitidos[0]).toEqual(jasmine.objectContaining({ nombre: 'Almuerzo en El Corral', monto: 25000 }));
  });

  it('un silencio con texto ya dictado no es un error: sigue escuchando', () => {
    crear(true);
    pulsar('.rr-microfono');
    oye('taxi 12 mil');
    termina();
    falla('no-speech');
    termina();
    expect(microfono()!.getAttribute('aria-pressed')).toBe('true');
    expect(aviso()).toBe('Escuchando…');
    expect(DictadoFalso.ultimo.start).toHaveBeenCalled();
    expect(campo().value).toBe('taxi 12 mil');
  });

  describe('con el reloj controlado', () => {
    beforeEach(() => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(2026, 11, 13, 10));
    });
    afterEach(() => jasmine.clock().uninstall());

    it('se detiene solo a los ocho segundos sin oír nada nuevo', () => {
      crear(true);
      pulsar('.rr-microfono');
      jasmine.clock().tick(5000);
      oye('taxi 12 mil');
      jasmine.clock().tick(7999);
      fixture.detectChanges();
      expect(microfono()!.getAttribute('aria-pressed')).toBe('true');

      const dictado = DictadoFalso.ultimo;
      jasmine.clock().tick(1);
      fixture.detectChanges();
      expect(dictado.stop).toHaveBeenCalled();
      expect(DictadoFalso.ultimo).toBe(dictado);
      expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
      expect(aviso()).toBe('');
      expect(campo().value).toBe('taxi 12 mil');
    });

    it('si en ese tiempo no oyó nada, lo dice', () => {
      crear(true);
      pulsar('.rr-microfono');
      jasmine.clock().tick(6000);
      falla('no-speech');
      termina();
      expect(aviso()).toBe('Escuchando…');
      jasmine.clock().tick(2000);
      fixture.detectChanges();
      expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
      expect(aviso()).toBe('No te escuché. Inténtalo otra vez.');
    });

    it('no reinicia en bucle cuando las sesiones terminan enseguida sin resultado', () => {
      crear(true);
      pulsar('.rr-microfono');
      termina();
      const segunda = DictadoFalso.ultimo;
      jasmine.clock().tick(299);
      termina();
      expect(DictadoFalso.ultimo).toBe(segunda);
      expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
    });

    it('sí reinicia cuando las sesiones sin resultado terminan espaciadas', () => {
      crear(true);
      pulsar('.rr-microfono');
      termina();
      const segunda = DictadoFalso.ultimo;
      jasmine.clock().tick(300);
      termina();
      expect(DictadoFalso.ultimo).not.toBe(segunda);
      expect(microfono()!.getAttribute('aria-pressed')).toBe('true');
    });
  });

  it('se detiene si no puede volver a escuchar tras una pausa', () => {
    crear(true);
    pulsar('.rr-microfono');
    oye('taxi 12 mil');
    const original = ventana['webkitSpeechRecognition'];
    (fixture.componentInstance as unknown as { Reconocedor: unknown }).Reconocedor = class extends DictadoFalso {
      override start = jasmine.createSpy('start').and.throwError('ocupado');
    };
    termina();
    expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
    expect(aviso()).toBe('El dictado no está disponible en este momento. Escribe la frase o usa el micrófono del teclado.');
    expect(campo().value).toBe('taxi 12 mil');
    ventana['webkitSpeechRecognition'] = original;
  });

  it('explica el fallo de permiso sin bloquear el campo y el aviso se va al escribir', () => {
    crear(true);
    pulsar('.rr-microfono');
    const dictado = DictadoFalso.ultimo;
    falla('not-allowed');
    termina();
    expect(DictadoFalso.ultimo).toBe(dictado);
    expect(aviso()).toBe('No tenemos permiso para usar el micrófono. Puedes escribir la frase o dictarla con el teclado.');
    expect(microfono()!.getAttribute('aria-pressed')).toBe('false');
    expect(campo().disabled).toBeFalse();
    escribir('taxi 12 mil');
    expect(aviso()).toBe('');
  });

  it('sin conexión, el fallo de red pide conexión y conserva el micrófono', () => {
    spyOnProperty(navigator, 'onLine').and.returnValue(false);
    crear(true);
    pulsar('.rr-microfono');
    falla('network');
    termina();
    expect(aviso()).toBe('El dictado necesita conexión. Escribe la frase o usa el micrófono del teclado.');
    expect(microfono()).not.toBeNull();
    expect(sessionStorage.getItem('hb-sin-dictado')).toBeNull();
  });

  it('con conexión, el fallo de red es del navegador: lo explica y retira el micrófono el resto de la sesión', () => {
    crear(true);
    pulsar('.rr-microfono');
    falla('network');
    termina();
    expect(aviso()).toBe('Este navegador no pudo usar su servicio de dictado. Prueba en Chrome o usa el micrófono del teclado.');
    expect(microfono()).toBeNull();
    expect(campo().classList).not.toContain('rr-campo--con-dictado');

    fixture.nativeElement.remove();
    TestBed.resetTestingModule();
    crear(true);
    expect(microfono()).toBeNull();
  });
});
