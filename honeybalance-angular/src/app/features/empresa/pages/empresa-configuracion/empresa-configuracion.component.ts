import { ChangeDetectorRef, Component, signal, ChangeDetectionStrategy, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService, NegocioConfig } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaResumen, TIPOS_DOCUMENTO } from '../../models/empresa.models';

type ConfigTab = 'negocio' | 'tributario' | 'moneda' | 'empresas';
type CalidadEmpresa = 'responsableIva' | 'regimenSimple' | 'agenteRetencion' | 'granContribuyente' | 'autorretenedor';

interface NavTab {
  key: ConfigTab;
  label: string;
  icon: string;
}

const TABS: NavTab[] = [
  {
    key: 'negocio',
    label: 'Mi Negocio',
    icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
  },
  {
    key: 'tributario',
    label: 'Perfil Tributario',
    icon: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
  },
  {
    key: 'moneda',
    label: 'Moneda y Formato',
    icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    key: 'empresas',
    label: 'Empresas',
    icon: 'M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01',
  },
];

const CALIDADES: { campo: CalidadEmpresa; nombre: string; detalle: string }[] = [
  { campo: 'responsableIva', nombre: 'Responsable de IVA', detalle: 'Cobra y declara IVA en sus ventas' },
  { campo: 'regimenSimple', nombre: 'Régimen simple de tributación', detalle: 'No le practican retención en la fuente ni reteICA' },
  { campo: 'agenteRetencion', nombre: 'Agente de retención', detalle: 'Retiene en la fuente al pagar a sus proveedores' },
  { campo: 'granContribuyente', nombre: 'Gran contribuyente', detalle: 'Calificado así por la DIAN' },
  { campo: 'autorretenedor', nombre: 'Autorretenedor', detalle: 'Sus clientes no le practican retención en la fuente' },
];

const MONEDAS = [
  { code: 'MXN', label: 'Peso mexicano (MXN)' },
  { code: 'COP', label: 'Peso colombiano (COP)' },
  { code: 'USD', label: 'Dólar estadounidense (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
];

@Component({
  selector: 'app-empresa-configuracion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './empresa-configuracion.component.html',
  styleUrl: './empresa-configuracion.component.scss',
})
export class EmpresaConfiguracionComponent {
  readonly cfgSvc = inject(EmpresaConfigService);
  readonly store = inject(EmpresaStoreService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly tabs = TABS;
  readonly monedas = MONEDAS;
  readonly calidades = CALIDADES;
  readonly tiposDocumento = TIPOS_DOCUMENTO;

  nuevaEmpresa = '';
  readonly porEliminar = signal<EmpresaResumen | null>(null);
  /** Motivo con el que el servidor rechazó la última operación sobre empresas. */
  readonly errorEmpresas = signal<string | null>(null);

  tabActivo = signal<ConfigTab>('negocio');
  guardadoExito = signal(false);

  // Copia local del formulario (borrador hasta que el usuario guarda)
  negocio: NegocioConfig = { nombre: '', tipo: 'SAS', rfc: '', pais: 'Colombia', ciudad: '', tel: '', web: '', correo: '', desc: '' };
  monedaSel = 'COP';
  localeSel = 'es-CO';
  showCents = false;
  showSymbol = true;

  constructor() {
    // El formulario sigue al servicio: cambia cuando responde el servidor o se abre otra empresa.
    effect(() => {
      this.negocio = { ...this.cfgSvc.negocio() };

      const m = this.cfgSvc.moneda();
      this.monedaSel = m.monedaSel;
      this.localeSel = m.localeSel;
      this.showCents = m.showCents;
      this.showSymbol = m.showSymbol;
      this.cdr.markForCheck();
    });
  }

  abrirTab(tab: ConfigTab): void {
    this.tabActivo.set(tab);
    if (tab === 'empresas') {
      this.errorEmpresas.set(null);
      this.porEliminar.set(null);
      void this.store.cargarEmpresas();
    }
  }

  /** Antes de la primera carga no se sabe cuál está abierta: sin elección, es la predeterminada. */
  abierta(empresa: EmpresaResumen): boolean {
    const id = this.store.empresaId();
    return id ? empresa.id === id : empresa.predeterminada;
  }

  abrirEmpresa(empresa: EmpresaResumen): void {
    this.errorEmpresas.set(null);
    this.store.cambiarEmpresa(empresa.id);
  }

  async crearEmpresa(): Promise<void> {
    const nombre = this.nuevaEmpresa.trim();
    if (!nombre) return;
    const error = await this.store.crearEmpresa(nombre);
    this.errorEmpresas.set(error);
    if (!error) this.nuevaEmpresa = '';
    this.cdr.markForCheck();
  }

  async predeterminar(empresa: EmpresaResumen): Promise<void> {
    this.errorEmpresas.set(await this.store.predeterminarEmpresa(empresa.id));
  }

  pedirEliminar(empresa: EmpresaResumen): void {
    this.errorEmpresas.set(null);
    this.porEliminar.set(empresa);
  }

  async eliminarEmpresa(): Promise<void> {
    const empresa = this.porEliminar();
    if (!empresa) return;
    this.porEliminar.set(null);
    this.errorEmpresas.set(await this.store.eliminarEmpresa(empresa.id));
  }

  guardarNegocio(): void {
    this.cfgSvc.updateNegocio({ ...this.negocio });
    this.mostrarExito();
  }

  guardarMoneda(): void {
    this.cfgSvc.updateMoneda({
      monedaSel: this.monedaSel,
      localeSel: this.localeSel,
      showCents: this.showCents,
      showSymbol: this.showSymbol,
    });
    this.mostrarExito();
  }

  previewMonto(): string {
    if (this.showSymbol) {
      return new Intl.NumberFormat(this.localeSel, {
        style: 'currency',
        currency: this.monedaSel,
        minimumFractionDigits: this.showCents ? 2 : 0,
        maximumFractionDigits: this.showCents ? 2 : 0,
      }).format(1250000);
    }
    return new Intl.NumberFormat(this.localeSel, {
      style: 'decimal',
      minimumFractionDigits: this.showCents ? 2 : 0,
      maximumFractionDigits: this.showCents ? 2 : 0,
    }).format(1250000);
  }

  private mostrarExito(): void {
    this.guardadoExito.set(true);
    setTimeout(() => this.guardadoExito.set(false), 2000);
  }
}
