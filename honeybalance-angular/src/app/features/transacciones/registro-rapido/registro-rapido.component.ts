import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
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
  'no-speech': 'No te escuché. Inténtalo otra vez.',
  aborted: '',
};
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
  private store = inject(TransaccionesStoreService);
  private cola = inject(ColaMovimientosService);
  private prefs = inject(UserPreferencesService);
  private campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');

  /** El movimiento entendido, con el tipo y el monto que el usuario dejó elegidos, para confirmarlo en el formulario. */
  readonly revisar = output<MovimientoInterpretado>();

  private readonly Reconocedor: ConstructorReconocimiento | undefined =
    (window as unknown as Record<string, ConstructorReconocimiento | undefined>)['SpeechRecognition'] ??
    (window as unknown as Record<string, ConstructorReconocimiento | undefined>)['webkitSpeechRecognition'];
  private reconocimiento: Reconocimiento | null = null;

  readonly hayDictado = !!this.Reconocedor;
  readonly texto = signal('');
  readonly escuchando = signal(false);
  readonly aviso = signal('');

  readonly leido = computed(() => interpretarFrase(this.texto(), fechaLocal(), this.store.transacciones()));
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

  private readonly guardados = computed(
    () => this.store.transacciones().length + this.cola.operaciones().filter((o) => o.tipo === 'crear').length,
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
    inject(DestroyRef).onDestroy(() => this.reconocimiento?.abort());
  }

  escribir(valor: string): void {
    this.texto.set(valor);
    this.enRevision = null;
    this.aviso.set('');
  }

  dinero(valor: number): string {
    return this.prefs.formatCurrency(valor);
  }

  alternarTipo(): void {
    this.tipo.update((t) => (t === 'gasto' ? 'ingreso' : 'gasto'));
  }

  alternarDictado(): void {
    if (this.escuchando()) {
      this.reconocimiento?.stop();
      return;
    }
    if (!this.Reconocedor) return;
    const previo = this.texto().trim();
    const r = new this.Reconocedor();
    r.lang = 'es-CO';
    r.interimResults = true;
    r.onresult = (evento) => {
      const dictado = Array.from(evento.results, (resultado) => resultado[0].transcript).join(' ');
      this.escribir(`${previo} ${dictado}`.trim());
    };
    r.onerror = (evento) => this.aviso.set(AVISOS_DICTADO[evento.error] ?? DICTADO_NO_DISPONIBLE);
    r.onend = () => this.escuchando.set(false);
    this.reconocimiento = r;
    this.aviso.set('');
    try {
      r.start();
      this.escuchando.set(true);
    } catch {
      this.aviso.set(DICTADO_NO_DISPONIBLE);
    }
  }

  enviar(): void {
    if (!this.texto().trim()) return;
    this.reconocimiento?.stop();
    this.enRevision = this.guardados();
    this.revisar.emit({ ...this.leido(), tipo: this.tipo(), monto: this.monto() });
  }
}
