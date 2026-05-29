import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';
import { ModalService } from '../../../../../core/services/modal.service';
import { RegisterModalComponent } from '../../../../../layout/modals/register-modal/register-modal.component';

export type ToolId =
  | 'presupuesto'
  | 'ahorro'
  | 'deudas'
  | 'hormiga'
  | 'emergencia'
  | 'suscripciones';

interface SidebarTool {
  id: ToolId;
  name: string;
  desc: string;
  iconType: string;
  iconColor: string;
  bgColor: string;
}

interface SuscripcionPreset {
  id: string;
  name: string;
  categoria: string;
  monto: number;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-entornos-content',
  standalone: true,
  imports: [CommonModule, FormsModule, InViewportDirective],
  templateUrl: './entornos-content.component.html',
  styleUrls: ['./entornos-content.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntornosContentComponent {
  private modal = inject(ModalService);

  selectedTool = signal<ToolId>('presupuesto');

  readonly sidebarTools: SidebarTool[] = [
    {
      id: 'presupuesto',
      name: 'Presupuesto 50/30/20',
      desc: 'Distribuye tus ingresos inteligentemente',
      iconType: 'calculator',
      iconColor: '#9ca3af',
      bgColor: 'rgba(156,163,175,0.12)',
    },
    {
      id: 'ahorro',
      name: 'Calculadora de Ahorro',
      desc: 'Planifica tu meta con interés compuesto',
      iconType: 'dollar',
      iconColor: '#22c55e',
      bgColor: 'rgba(34,197,94,0.12)',
    },
    {
      id: 'deudas',
      name: 'Eliminador de Deudas',
      desc: 'Avalancha vs Bola de Nieve',
      iconType: 'credit-card',
      iconColor: '#f43f5e',
      bgColor: 'rgba(244,63,94,0.12)',
    },
    {
      id: 'hormiga',
      name: 'Gastos Hormiga',
      desc: 'Descubre el impacto de los pequeños gastos',
      iconType: 'trending-up',
      iconColor: '#f6c667',
      bgColor: 'rgba(246,198,103,0.12)',
    },
    {
      id: 'emergencia',
      name: 'Fondo de Emergencia',
      desc: 'Calcula tu colchón ideal',
      iconType: 'shield',
      iconColor: '#3b82f6',
      bgColor: 'rgba(59,130,246,0.12)',
    },
    {
      id: 'suscripciones',
      name: 'Control de Suscripciones',
      desc: 'Audita y optimiza tus suscripciones',
      iconType: 'refresh',
      iconColor: '#a855f7',
      bgColor: 'rgba(168,85,247,0.12)',
    },
  ];

  // ── Presupuesto 50/30/20 ──────────────────────────────────────────────────
  presupuestoIngreso = signal(3500000);
  presupuestoCategoria = signal<'necesidades' | 'deseos' | 'ahorro'>('necesidades');

  presupuestoNecesidades = computed(() => this.presupuestoIngreso() * 0.5);
  presupuestoDeseos = computed(() => this.presupuestoIngreso() * 0.3);
  presupuestoAhorro = computed(() => this.presupuestoIngreso() * 0.2);

  presupuestoCatItems = computed(() => {
    const base = this.presupuestoIngreso();
    const cat = this.presupuestoCategoria();
    if (cat === 'necesidades') {
      return [
        { label: 'Vivienda / Arriendo', amount: base * 0.25 },
        { label: 'Alimentación', amount: base * 0.12 },
        { label: 'Transporte', amount: base * 0.08 },
        { label: 'Servicios', amount: base * 0.05 },
      ];
    } else if (cat === 'deseos') {
      return [
        { label: 'Entretenimiento', amount: base * 0.10 },
        { label: 'Restaurantes', amount: base * 0.08 },
        { label: 'Ropa / Moda', amount: base * 0.07 },
        { label: 'Hobbies', amount: base * 0.05 },
      ];
    } else {
      return [
        { label: 'Fondo de emergencia', amount: base * 0.08 },
        { label: 'Inversión', amount: base * 0.07 },
        { label: 'Meta de ahorro', amount: base * 0.05 },
      ];
    }
  });

  presupuestoCatPercent = computed(() => {
    const cat = this.presupuestoCategoria();
    return cat === 'necesidades' ? 50 : cat === 'deseos' ? 30 : 20;
  });

  presupuestoCatLabel = computed(() => {
    const cat = this.presupuestoCategoria();
    return cat === 'necesidades' ? 'Necesidades' : cat === 'deseos' ? 'Deseos' : 'Ahorro';
  });

  presupuestoCatAmount = computed(() => {
    const cat = this.presupuestoCategoria();
    return cat === 'necesidades'
      ? this.presupuestoNecesidades()
      : cat === 'deseos'
        ? this.presupuestoDeseos()
        : this.presupuestoAhorro();
  });

  setPresupuestoCategoria(cat: 'necesidades' | 'deseos' | 'ahorro'): void {
    this.presupuestoCategoria.set(cat);
  }

  onPresupuestoIngresoChange(val: string): void {
    const n = Number(val.replace(/\D/g, ''));
    if (!isNaN(n)) this.presupuestoIngreso.set(n);
  }

  // ── Calculadora de Ahorro ────────────────────────────────────────────────
  ahorroMeta = signal(2500000);
  ahorroActual = signal(500000);
  ahorroMeses = signal(12);
  ahorroTasaAnual = signal(4);
  ahorroCalculado = signal(false);

  ahorroAporteMensual = computed(() => {
    const FV = this.ahorroMeta();
    const PV = this.ahorroActual();
    const n = this.ahorroMeses();
    const r = this.ahorroTasaAnual() / 100 / 12;
    if (r === 0) return (FV - PV) / n;
    const factor = Math.pow(1 + r, n);
    return ((FV - PV * factor) * r) / (factor - 1);
  });

  ahorroInteresTotal = computed(() => {
    const PMT = this.ahorroAporteMensual();
    const n = this.ahorroMeses();
    const PV = this.ahorroActual();
    return this.ahorroMeta() - (PV + PMT * n);
  });

  calcularAhorro(): void {
    this.ahorroCalculado.set(true);
  }

  resetAhorro(): void {
    this.ahorroCalculado.set(false);
  }

  // ── Eliminador de Deudas ─────────────────────────────────────────────────
  deudaNombre = signal('BBVA');
  deudaSaldo = signal(5000000);
  deudaTasaMensual = signal(1.5);
  deudaPagoMensual = signal(200000);
  deudaCalculada = signal(false);

  deudaMesesAvalanche = computed(() => {
    let saldo = this.deudaSaldo();
    const r = this.deudaTasaMensual() / 100;
    const pago = this.deudaPagoMensual();
    if (pago <= saldo * r) return 999;
    let meses = 0;
    while (saldo > 0 && meses < 999) {
      saldo = saldo * (1 + r) - pago;
      meses++;
    }
    return meses;
  });

  deudaMesesSnowball = computed(() => {
    return Math.ceil(this.deudaMesesAvalanche() * 1.08);
  });

  deudaInteresAvalanche = computed(() => {
    const meses = this.deudaMesesAvalanche();
    return this.deudaPagoMensual() * meses - this.deudaSaldo();
  });

  deudaInteresSnowball = computed(() => {
    const meses = this.deudaMesesSnowball();
    return this.deudaPagoMensual() * meses - this.deudaSaldo();
  });

  calcularDeudas(): void {
    this.deudaCalculada.set(true);
  }

  resetDeudas(): void {
    this.deudaCalculada.set(false);
  }

  // ── Gastos Hormiga ────────────────────────────────────────────────────────
  readonly MAX_HORMIGA = 3;

  readonly hormigaPresets = [
    { id: 'cafe', label: 'Café diario', emoji: '☕', monto: 5000 },
    { id: 'almuerzo', label: 'Almuerzo fuera', emoji: '🍱', monto: 15000 },
    { id: 'snack', label: 'Snacks', emoji: '🍪', monto: 3000 },
    { id: 'cigarrillo', label: 'Cigarrillos', emoji: '🚬', monto: 8000 },
    { id: 'taxi', label: 'Taxi extra', emoji: '🚕', monto: 12000 },
    { id: 'delivery', label: 'Delivery', emoji: '📦', monto: 18000 },
  ];

  hormigaActivos = signal<Set<string>>(new Set(['cafe']));

  hormigaTotalMensual = computed(() => {
    const activos = this.hormigaActivos();
    return this.hormigaPresets
      .filter((p) => activos.has(p.id))
      .reduce((sum, p) => sum + p.monto * 30, 0);
  });

  hormigaTotalAnual = computed(() => this.hormigaTotalMensual() * 12);

  hormigaOportunidad = computed(() => {
    const PMT = this.hormigaTotalMensual();
    const r = 0.12 / 12;
    const n = 12;
    return PMT * ((Math.pow(1 + r, n) - 1) / r);
  });

  isHormigaActivo(id: string): boolean {
    return this.hormigaActivos().has(id);
  }

  toggleHormiga(id: string): void {
    const set = new Set(this.hormigaActivos());
    if (set.has(id)) {
      set.delete(id);
    } else if (set.size < this.MAX_HORMIGA) {
      set.add(id);
    }
    this.hormigaActivos.set(set);
  }

  hormigaCanAdd(id: string): boolean {
    const set = this.hormigaActivos();
    return set.has(id) || set.size < this.MAX_HORMIGA;
  }

  // ── Fondo de Emergencia ───────────────────────────────────────────────────
  fondoLaboral = signal<'estable' | 'independiente' | 'freelance'>('estable');
  fondoEstabilidad = signal<'alta' | 'media' | 'baja'>('alta');
  fondoDependientes = signal<0 | 1 | 2 | 3>(0);
  fondoGastosMensuales = signal(2000000);

  fondoMesesRecomendados = computed(() => {
    let meses = 3;
    const laboral = this.fondoLaboral();
    const estabilidad = this.fondoEstabilidad();
    const dep = this.fondoDependientes();
    if (laboral === 'independiente') meses += 2;
    else if (laboral === 'freelance') meses += 3;
    if (estabilidad === 'media') meses += 1;
    else if (estabilidad === 'baja') meses += 2;
    if (dep >= 1) meses += 1;
    if (dep >= 2) meses += 1;
    return Math.min(meses, 9);
  });

  fondoObjetivo = computed(() => this.fondoGastosMensuales() * this.fondoMesesRecomendados());

  fondoRiesgoLabel = computed(() => {
    const m = this.fondoMesesRecomendados();
    if (m <= 4) return 'Bajo';
    if (m <= 6) return 'Moderado';
    return 'Alto';
  });

  fondoRiesgoColor = computed(() => {
    const m = this.fondoMesesRecomendados();
    if (m <= 4) return '#22c55e';
    if (m <= 6) return '#f6c667';
    return '#f43f5e';
  });

  readonly laboralOpts: { v: string; l: string; path: string }[] = [
    { v: 'estable', l: 'Empleado', path: 'M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM8 7V5a2 2 0 014 0v2' },
    { v: 'independiente', l: 'Independiente', path: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
    { v: 'freelance', l: 'Freelance', path: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  ];

  readonly estabilidadOpts: { v: string; l: string; color: string }[] = [
    { v: 'alta', l: 'Alta', color: '#22c55e' },
    { v: 'media', l: 'Media', color: '#f6c667' },
    { v: 'baja', l: 'Baja', color: '#f43f5e' },
  ];

  setFondoLaboral(v: 'estable' | 'independiente' | 'freelance'): void {
    this.fondoLaboral.set(v);
  }

  setFondoEstabilidad(v: 'alta' | 'media' | 'baja'): void {
    this.fondoEstabilidad.set(v);
  }

  setFondoDependientes(v: 0 | 1 | 2 | 3): void {
    this.fondoDependientes.set(v);
  }

  // ── Control de Suscripciones ──────────────────────────────────────────────
  readonly MAX_SUSC = 3;

  readonly suscPopulares: SuscripcionPreset[] = [
    { id: 'netflix', name: 'Netflix', categoria: 'Entretenimiento', monto: 17900, icon: '🎬', color: '#e50914' },
    { id: 'spotify', name: 'Spotify', categoria: 'Música', monto: 8900, icon: '🎵', color: '#1db954' },
    { id: 'youtube', name: 'YouTube Premium', categoria: 'Video', monto: 14900, icon: '▶️', color: '#ff0000' },
    { id: 'amazon', name: 'Amazon Prime', categoria: 'Compras', monto: 12000, icon: '📦', color: '#ff9900' },
    { id: 'disney', name: 'Disney+', categoria: 'Entretenimiento', monto: 15900, icon: '✨', color: '#113ccf' },
    { id: 'adobe', name: 'Adobe CC', categoria: 'Productividad', monto: 85000, icon: '🎨', color: '#ff0000' },
  ];

  suscActivas = signal<Set<string>>(new Set(['netflix']));

  suscTotalMensual = computed(() => {
    const activas = this.suscActivas();
    return this.suscPopulares
      .filter((s) => activas.has(s.id))
      .reduce((sum, s) => sum + s.monto, 0);
  });

  suscTotalAnual = computed(() => this.suscTotalMensual() * 12);

  isSuscActiva(id: string): boolean {
    return this.suscActivas().has(id);
  }

  toggleSusc(id: string): void {
    const set = new Set(this.suscActivas());
    if (set.has(id)) {
      set.delete(id);
    } else if (set.size < this.MAX_SUSC) {
      set.add(id);
    }
    this.suscActivas.set(set);
  }

  suscCanAdd(id: string): boolean {
    return this.suscActivas().has(id) || this.suscActivas().size < this.MAX_SUSC;
  }

  suscActivasList = computed(() => {
    const activas = this.suscActivas();
    return this.suscPopulares.filter((s) => activas.has(s.id));
  });

  // ── Shared ────────────────────────────────────────────────────────────────
  selectTool(id: ToolId): void {
    this.selectedTool.set(id);
  }

  openRegister(): void {
    this.modal.openRegister(RegisterModalComponent);
  }

  formatCLP(value: number): string {
    return '$' + Math.round(value).toLocaleString('es-CO');
  }

  formatMeses(m: number): string {
    return m === 1 ? '1 mes' : `${m} meses`;
  }
}
