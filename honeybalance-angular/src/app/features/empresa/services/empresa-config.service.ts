import { Injectable, signal, computed } from '@angular/core';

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
}

export interface MonedaConfig {
  monedaSel: string;
  localeSel: string;
  showCents: boolean;
  showSymbol: boolean;
}

const STORAGE_KEY = 'honeybalance_empresa_config';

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

@Injectable({ providedIn: 'root' })
export class EmpresaConfigService {
  private readonly _negocio = signal<NegocioConfig>({ ...DEFAULT_NEGOCIO });
  private readonly _moneda = signal<MonedaConfig>({ ...DEFAULT_MONEDA });

  readonly negocio = this._negocio.asReadonly();
  readonly moneda = this._moneda.asReadonly();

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
    this.cargarDesdeStorage();
  }

  updateNegocio(data: Partial<NegocioConfig>): void {
    this._negocio.update(n => ({ ...n, ...data }));
    this.persistir();
  }

  updateMoneda(data: Partial<MonedaConfig>): void {
    this._moneda.update(m => ({ ...m, ...data }));
    this.persistir();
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

  private cargarDesdeStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw);
      if (cfg.negocio) this._negocio.set({ ...DEFAULT_NEGOCIO, ...cfg.negocio });
      if (cfg.moneda) this._moneda.set({ ...DEFAULT_MONEDA, ...cfg.moneda });
    } catch {}
  }

  resetear(): void {
    localStorage.removeItem(STORAGE_KEY);
    this._negocio.set({ ...DEFAULT_NEGOCIO });
    this._moneda.set({ ...DEFAULT_MONEDA });
  }

  private persistir(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ negocio: this._negocio(), moneda: this._moneda() }),
      );
    } catch {}
  }
}
