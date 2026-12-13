import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { TipoPersona } from '../models/empresa.models';

export interface NegocioConfig {
  nombre: string;
  tipo: string;
  rfc: string;
  pais: string;
  ciudad: string;
  tel: string;
  web: string;
  correo: string;
  desc: string;
  // Perfil tributario. Opcional: lo que este navegador no ha recibido del servidor no se envía,
  // y el servidor conserva lo que tenía guardado.
  tipoPersona?: TipoPersona;
  tipoDocumento?: string;
  /** Lo calcula el servidor a partir del NIT; nunca se envía. */
  digitoVerificacion?: number | null;
  responsableIva?: boolean;
  regimenSimple?: boolean;
  agenteRetencion?: boolean;
  granContribuyente?: boolean;
  autorretenedor?: boolean;
  municipio?: string;
  tarifaIcaPorMil?: number | null;
  plazoPagoDias?: number | null;
}

export interface MonedaConfig {
  monedaSel: string;
  localeSel: string;
  showCents: boolean;
  showSymbol: boolean;
}

export interface ConfiguracionEmpresa {
  negocio: NegocioConfig;
  moneda: MonedaConfig;
}

const KEY_CONFIG = 'empresa_config';
const KEY_EMPRESA = 'empresa_activa';
/** Clave anterior, compartida por todos los usuarios del navegador. Solo se lee para subirla al servidor. */
const KEY_ANTERIOR = 'honeybalance_empresa_config';

const DEFAULT_NEGOCIO: NegocioConfig = {
  nombre: '',
  tipo: 'SAS',
  rfc: '',
  pais: 'Colombia',
  ciudad: '',
  tel: '',
  web: '',
  correo: '',
  desc: '',
};

const DEFAULT_MONEDA: MonedaConfig = {
  monedaSel: 'COP',
  localeSel: 'es-CO',
  showCents: false,
  showSymbol: true,
};

/** Mensaje de una respuesta de error de la API: el de la regla de negocio o el primero de validación. */
export function mensajeDeError(error: unknown): string | undefined {
  const respuesta = (error as HttpErrorResponse)?.error;
  return respuesta?.mensaje ?? Object.values<string[]>(respuesta?.errors ?? {})[0]?.[0];
}

@Injectable({ providedIn: 'root' })
export class EmpresaConfigService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly storage = inject(UserStorageService);
  private guardadoPendiente = false;

  private readonly _negocio = signal<NegocioConfig>({ ...DEFAULT_NEGOCIO });
  private readonly _moneda = signal<MonedaConfig>({ ...DEFAULT_MONEDA });

  private readonly _empresaElegida = signal<string | null>(null);

  readonly negocio = this._negocio.asReadonly();
  readonly moneda = this._moneda.asReadonly();
  /** Empresa que eligió el usuario; sin ella la API trabaja sobre la predeterminada. */
  readonly empresaElegida = this._empresaElegida.asReadonly();

  readonly nombreEmpresa = computed(() => this._negocio().nombre || 'Mi Empresa');

  readonly inicialesEmpresa = computed(() => {
    const nombre = this._negocio().nombre || 'Mi Empresa';
    return nombre
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('');
  });

  constructor() {
    this.cargarCopiaLocal();
  }

  elegirEmpresa(id: string | null): void {
    this._empresaElegida.set(id);
    if (id) this.storage.setItem(KEY_EMPRESA, id);
    else this.storage.removeItem(KEY_EMPRESA);
  }

  updateNegocio(data: Partial<NegocioConfig>): void {
    this._negocio.update(n => ({ ...n, ...data }));
    this.guardar();
  }

  updateMoneda(data: Partial<MonedaConfig>): void {
    this._moneda.update(m => ({ ...m, ...data }));
    this.guardar();
  }

  /** Configuración recibida del servidor. */
  aplicar(cfg: ConfiguracionEmpresa): void {
    this._negocio.set({ ...DEFAULT_NEGOCIO, ...cfg.negocio });
    this._moneda.set({ ...DEFAULT_MONEDA, ...cfg.moneda });
    this.persistir();
    localStorage.removeItem(KEY_ANTERIOR);
  }

  /** Configuración que este navegador guardó antes de que existiera la API, si la hay. */
  configuracionAnterior(): ConfiguracionEmpresa | null {
    try {
      const cfg = JSON.parse(localStorage.getItem(KEY_ANTERIOR) ?? 'null');
      if (!cfg?.negocio && !cfg?.moneda) return null;
      return {
        negocio: { ...DEFAULT_NEGOCIO, ...cfg.negocio },
        moneda: { ...DEFAULT_MONEDA, ...cfg.moneda },
      };
    } catch {
      return null;
    }
  }

  /**
   * Formatea un número como moneda usando la config activa.
   * Al leer _moneda() dentro de un contexto reactivo (template, computed, effect),
   * Angular rastrea la dependencia y re-renderiza automáticamente al cambiar la config.
   */
  formatMonto(n: number): string {
    const cfg = this._moneda();
    if (cfg.showSymbol) {
      return new Intl.NumberFormat(cfg.localeSel, {
        style: 'currency',
        currency: cfg.monedaSel,
        minimumFractionDigits: cfg.showCents ? 2 : 0,
        maximumFractionDigits: cfg.showCents ? 2 : 0,
      }).format(Math.abs(n));
    }
    return new Intl.NumberFormat(cfg.localeSel, {
      style: 'decimal',
      minimumFractionDigits: cfg.showCents ? 2 : 0,
      maximumFractionDigits: cfg.showCents ? 2 : 0,
    }).format(Math.abs(n));
  }

  /** formatMonto quita el signo: un saldo puede ser negativo y debe verse. */
  formatSaldo(n: number): string {
    return (n < 0 ? '-' : '') + this.formatMonto(n);
  }

  /** Muestra la última configuración conocida del usuario actual mientras responde el servidor. */
  cargarCopiaLocal(): void {
    const cfg = this.storage.getItem<Partial<ConfiguracionEmpresa>>(KEY_CONFIG) ?? this.configuracionAnterior();
    this._negocio.set({ ...DEFAULT_NEGOCIO, ...cfg?.negocio });
    this._moneda.set({ ...DEFAULT_MONEDA, ...cfg?.moneda });
    this._empresaElegida.set(this.storage.getItem<string>(KEY_EMPRESA));
  }

  /** La copia local era de otra empresa: se deja de mostrar hasta que responda el servidor. */
  descartarCopia(): void {
    this.storage.removeItem(KEY_CONFIG);
    this._negocio.set({ ...DEFAULT_NEGOCIO });
    this._moneda.set({ ...DEFAULT_MONEDA });
  }

  /** Borra la copia de este navegador; la configuración guardada en el servidor no cambia. */
  resetear(): void {
    this.storage.removeItem(KEY_CONFIG);
    localStorage.removeItem(KEY_ANTERIOR);
    this._negocio.set({ ...DEFAULT_NEGOCIO });
    this._moneda.set({ ...DEFAULT_MONEDA });
  }

  private persistir(): void {
    this.storage.setItem(KEY_CONFIG, { negocio: this._negocio(), moneda: this._moneda() });
  }

  /** Varios cambios seguidos (negocio y moneda en el mismo guardado) salen en una sola petición. */
  private guardar(): void {
    this.persistir();
    if (this.guardadoPendiente) return;
    this.guardadoPendiente = true;
    queueMicrotask(() => {
      this.guardadoPendiente = false;
      const { digitoVerificacion, ...negocio } = this._negocio();
      const empresa = this._empresaElegida();
      this.http
        .put<Partial<ConfiguracionEmpresa>>(
          `${environment.apiBase}/Empresa/configuracion`,
          { negocio, moneda: this._moneda() },
          { params: empresa ? { empresa } : {} },
        )
        .subscribe({
          next: guardada => {
            this._negocio.update(n => ({ ...n, digitoVerificacion: guardada?.negocio?.digitoVerificacion }));
            this.persistir();
          },
          error: (error: unknown) =>
            this.toast.error(mensajeDeError(error) ?? 'No se pudo guardar la configuración de la empresa.'),
        });
    });
  }
}
