import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { UserPreferencesService } from '../../../core/services/user-preferences.service';
import { HbIconComponent } from '../../../shared/components/icon/hb-icon.component';
import { ColaMovimientosService } from '../services/cola-movimientos.service';
import { TransaccionesStoreService } from '../services/transacciones-store.service';
import { GastoFrecuente, gastosFrecuentes } from './gastos-frecuentes';
import { Duda, interpretarFrase, MovimientoInterpretado } from './interpretar-frase';

interface Reconocimiento {
  lang: string;
  interimResults: boolean;
  onresult: ((evento: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((evento: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type ConstructorReconocimiento = new () => Reconocimiento;

const AVISOS_DICTADO: Record<string, string> = {
  'not-allowed': 'No tenemos permiso para usar el micrófono. Puedes escribir la frase o dictarla con el teclado.',
  'service-not-allowed': 'No tenemos permiso para usar el micrófono. Puedes escribir la frase o dictarla con el teclado.',
  network: 'El dictado necesita conexión. Escribe la frase o usa el micrófono del teclado.',
  aborted: '',
};
const NO_ESCUCHADO = 'No te escuché. Inténtalo otra vez.';
const DICTADO_SIN_SERVICIO = 'Este navegador no pudo usar su servicio de dictado. Prueba en Chrome o usa el micrófono del teclado.';
const CLAVE_SIN_DICTADO = 'hb-sin-dictado';
const SILENCIO_MAXIMO_MS = 8000;
const REINICIO_MINIMO_MS = 300;
const DICTADO_NO_DISPONIBLE = 'El dictado no está disponible en este momento. Escribe la frase o usa el micrófono del teclado.';

const TEXTO_DUDA: Partial<Record<Duda, string>> = {
  'varios-montos': 'Hay más de un monto: se tomó el primero. Registra el otro aparte.',
  'fecha-futura': 'Un movimiento no puede tener fecha futura: se dejó la de hoy.',
  prestamo: 'Un préstamo puede ser gasto o ingreso: revisa el tipo.',
};

const dosCifras = (n: number) => String(n).padStart(2, '0');

function fechaLocal(diasAtras = 0): string {
  const f = new Date();
  f.setDate(f.getDate() - diasAtras);
  return `${f.getFullYear()}-${dosCifras(f.getMonth() + 1)}-${dosCifras(f.getDate())}`;
}

@Component({
  selector: 'app-registro-rapido',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HbIconComponent],
  templateUrl: './registro-rapido.component.html',
  styleUrl: './registro-rapido.component.scss',
})
export class RegistroRapidoComponent {
  private injector = inject(Injector);
  // Se piden al usarlos: con `interprete` (Empresa) el componente no toca los datos personales.
  private get store() {
    return this.injector.get(TransaccionesStoreService);
  }
  private get cola() {
    return this.injector.get(ColaMovimientosService);
  }
  private get prefs() {
    return this.injector.get(UserPreferencesService);
  }
  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  /** El movimiento entendido, con el tipo y el monto que el usuario dejó elegidos, para confirmarlo en el formulario. */
  readonly revisar = output<MovimientoInterpretado>();

  /** Otra pantalla (Empresa) lee la frase a su manera: sin historial personal, sin frecuentes y con el tipo fijo. */
  readonly interprete = input<((texto: string, hoy: string) => MovimientoInterpretado) | null>(null);
  /** Cuántos registros tiene esa pantalla: cuando sube tras "Revisar", la frase ya se guardó. */
  readonly total = input<number | null>(null);
  readonly ejemplo = input('almuerzo 25 mil ayer');
  readonly formato = input<((valor: number) => string) | null>(null);

  private readonly Reconocedor: ConstructorReconocimiento | undefined =
    (window as unknown as Record<string, ConstructorReconocimiento | undefined>)['SpeechRecognition'] ??
    (window as unknown as Record<string, ConstructorReconocimiento | undefined>)['webkitSpeechRecognition'];
  private reconocimiento: Reconocimiento | null = null;
  // El navegador cierra cada sesión de dictado en la primera pausa: se encadenan sesiones hasta que el usuario termina.
  private dictadoPrevio = '';
  private oyoEnSesion = false;
  private oyoAlgo = false;
  private ultimoFinSinVoz = -Infinity;
  private corte: ReturnType<typeof setTimeout> | undefined;

  readonly hayDictado = signal(!!this.Reconocedor && !sessionStorage.getItem(CLAVE_SIN_DICTADO));
  readonly texto = signal('');
  readonly escuchando = signal(false);
  readonly aviso = signal('');

  readonly leido = computed(() => this.interprete()?.(this.texto(), fechaLocal()) ?? interpretarFrase(this.texto(), fechaLocal(), this.store.transacciones()));
  private readonly tipoLeido = computed(() => this.leido().tipo);
  private readonly montoLeido = computed(() => this.leido().monto);
  // Lo que el usuario elige a mano se conserva mientras siga escribiendo y solo se descarta si la lectura cambia.
  readonly tipo = linkedSignal(() => this.tipoLeido());
  readonly monto = linkedSignal(() => this.montoLeido());

  readonly dudas = computed(() =>
    this.leido()
      .dudas.map((d) => TEXTO_DUDA[d])
      .filter((t): t is string => !!t),
  );
  readonly fechaVisible = computed(() => {
    const fecha = this.leido().fecha;
    if (fecha === fechaLocal()) return 'Hoy';
    if (fecha === fechaLocal(1)) return 'Ayer';
    return new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(fecha));
  });

  readonly frecuentes = computed(() => (this.interprete() ? [] : gastosFrecuentes(this.store.transacciones())));

  private readonly guardados = computed(
    () => this.total() ?? this.store.transacciones().length + this.cola.operaciones().filter((o) => o.tipo === 'crear').length,
  );
  private enRevision: number | null = null;

  constructor() {
    // El formulario guarda por su cuenta: un movimiento más (en la lista o en la cola sin conexión) tras "Revisar" es el de esta frase.
    effect(() => {
      const total = this.guardados();
      if (this.enRevision !== null && total > this.enRevision) {
        this.enRevision = null;
        this.texto.set('');
      }
    });
    if (inject(ActivatedRoute).snapshot.queryParamMap.has('rapido')) {
      afterNextRender(() => this.campo().nativeElement.focus());
    }
    inject(DestroyRef).onDestroy(() => {
      this.escuchando.set(false);
      clearTimeout(this.corte);
      this.reconocimiento?.abort();
    });
  }

  escribir(valor: string): void {
    this.texto.set(valor);
    this.enRevision = null;
    this.aviso.set('');
  }

  dinero(valor: number): string {
    return this.formato()?.(valor) ?? this.prefs.formatCurrency(valor);
  }

  alternarTipo(): void {
    this.tipo.update((t) => (t === 'gasto' ? 'ingreso' : 'gasto'));
  }

  alternarDictado(): void {
    if (this.escuchando()) {
      this.detenerDictado();
      return;
    }
    if (!this.Reconocedor) return;
    this.aviso.set('');
    this.oyoAlgo = false;
    this.ultimoFinSinVoz = -Infinity;
    this.escuchando.set(true);
    this.esperarVoz();
    this.escucharSesion();
  }

  private escucharSesion(): void {
    this.dictadoPrevio = this.texto().trim();
    this.oyoEnSesion = false;
    const r = new this.Reconocedor!();
    r.lang = 'es-CO';
    r.interimResults = true;
    r.onresult = (evento) => {
      const dictado = Array.from(evento.results, (resultado) => resultado[0].transcript).join(' ');
      this.oyoEnSesion = this.oyoAlgo = true;
      this.escribir(`${this.dictadoPrevio} ${dictado}`.trim());
      this.esperarVoz();
    };
    r.onerror = (evento) => {
      // El silencio no corta el dictado: lo decide el tiempo máximo sin oír nada.
      if (evento.error === 'no-speech') return;
      // Hay Chromium sin servicio de voz (Brave): el dictado existe pero falla siempre, aun con internet.
      const sinServicio = evento.error === 'network' && navigator.onLine;
      if (sinServicio) {
        sessionStorage.setItem(CLAVE_SIN_DICTADO, '1');
        this.hayDictado.set(false);
      }
      this.detenerDictado(sinServicio ? DICTADO_SIN_SERVICIO : (AVISOS_DICTADO[evento.error] ?? DICTADO_NO_DISPONIBLE));
    };
    r.onend = () => {
      if (!this.escuchando() || this.reconocimiento !== r) return;
      if (!this.oyoEnSesion) {
        const ahora = Date.now();
        // Dos sesiones seguidas que mueren al instante: reiniciar otra vez sería un bucle.
        if (ahora - this.ultimoFinSinVoz < REINICIO_MINIMO_MS) {
          this.detenerDictado(this.oyoAlgo ? '' : DICTADO_NO_DISPONIBLE);
          return;
        }
        this.ultimoFinSinVoz = ahora;
      }
      this.escucharSesion();
    };
    this.reconocimiento = r;
    try {
      r.start();
    } catch {
      this.detenerDictado(DICTADO_NO_DISPONIBLE);
    }
  }

  private esperarVoz(): void {
    clearTimeout(this.corte);
    this.corte = setTimeout(() => this.detenerDictado(this.oyoAlgo ? '' : NO_ESCUCHADO), SILENCIO_MAXIMO_MS);
  }

  private detenerDictado(aviso = ''): void {
    this.escuchando.set(false);
    clearTimeout(this.corte);
    this.aviso.set(aviso);
    this.reconocimiento?.stop();
  }

  repetir(f: GastoFrecuente): void {
    this.revisar.emit({ ...f, fecha: fechaLocal(), dudas: [] });
  }

  enviar(): void {
    if (!this.texto().trim()) return;
    if (this.escuchando()) this.detenerDictado();
    this.enRevision = this.guardados();
    this.revisar.emit({ ...this.leido(), tipo: this.tipo(), monto: this.monto() });
  }
}
