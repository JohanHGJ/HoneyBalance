import {
  Component, inject, signal, computed, ViewChild, ElementRef,
  AfterViewInit, OnDestroy, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { Gasto, CATEGORIAS_GASTO, CategoriaGasto, COLORES_CATEGORIA } from '../../models/empresa.models';

Chart.register(...registerables);

type GastoForm = { fecha: string; proveedor: string; concepto: string; monto: string; categoria: CategoriaGasto; cuentaId: string };
const EMPTY_FORM: GastoForm = { fecha: '', proveedor: '', concepto: '', monto: '', categoria: 'Personal', cuentaId: '' };

function formatDate(iso: string): string {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}

@Component({
  selector: 'app-empresa-gastos',
  standalone: true,
  imports: [CommonModule, FormsModule, EmpresaSectionCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="egastos" style="font-family:'Inter',sans-serif">
      <!-- Header -->
      <div class="egastos__header">
        <div>
          <h1 class="egastos__title">Gastos</h1>
          <p class="egastos__sub">Controla en qué está gastando tu dinero</p>
        </div>
        <button class="egastos__add-btn" (click)="openModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Agregar Gasto
        </button>
      </div>

      <!-- Summary cards -->
      <div class="egastos__summary-grid">
        @for (card of summaryCards(); track card.label; let i = $index) {
          <div class="egastos__summary-card">
            <div class="egastos__card-icon" [style.background]="card.iconBg" [style.color]="card.color">
              @switch (i) {
                @case (0) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8v1m0 10v1M6 12H3m18 0h-3" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (1) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (2) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
                @case (3) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                }
              }
            </div>
            <div class="egastos__card-info">
              <div class="egastos__summary-label">{{ card.label }}</div>
              <div class="egastos__summary-value" [style.color]="card.color">{{ card.value }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Charts -->
      @if (store.gastos().length > 0) {
        <div class="egastos__charts-grid">
          <!-- Pie chart -->
          <app-empresa-section-card title="Gastos por Categoría" subtitle="Distribución acumulada">
            <div class="egastos__pie-wrap">
              <canvas #pieChart></canvas>
            </div>
          </app-empresa-section-card>

          <!-- Category breakdown -->
          <app-empresa-section-card title="Detalle por Categoría" subtitle="Acumulado">
            <div>
              @for (cat of store.gastosCategoriasEsteMes(); track cat.name) {
                <div class="egastos__cat-row">
                  <div class="egastos__cat-top">
                    <div class="egastos__cat-left">
                      <span class="egastos__cat-dot" [style.background]="cat.color"></span>
                      <span class="egastos__cat-name">{{ cat.name }}</span>
                      @if (cat.value > 30) {
                        <span class="egastos__cat-warn">⚠ Alto</span>
                      }
                    </div>
                    <div class="egastos__cat-right">
                      <span class="egastos__cat-pct">{{ cat.value }}%</span>
                      <span class="egastos__cat-amount">{{ cfg.formatMonto(cat.amount) }}</span>
                    </div>
                  </div>
                  <div class="egastos__cat-bar">
                    <div class="egastos__cat-bar-fill" [style.width.%]="cat.value" [style.background]="cat.color"></div>
                  </div>
                </div>
              }
            </div>
          </app-empresa-section-card>
        </div>
      }

      <!-- Tabla -->
      <app-empresa-section-card [title]="'Lista de Gastos'" [subtitle]="filtered().length + ' registro' + (filtered().length !== 1 ? 's' : '')">
        <div slot="action">
          <div class="egastos__filters">
            <div class="egastos__search-wrap">
              <svg class="egastos__search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" stroke-linecap="round"/></svg>
              <input [(ngModel)]="search" placeholder="Buscar..." class="egastos__search"/>
            </div>
            <select [(ngModel)]="filterCat" class="egastos__select">
              <option value="">Todas las categorías</option>
              @for (c of categorias; track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>
        </div>

        <!-- Table header -->
        <div class="egastos__table-head">
          @for (h of ['Fecha','Proveedor','Concepto','Categoría','Monto','']; track h) {
            <div>{{ h }}</div>
          }
        </div>

        @if (filtered().length === 0) {
          <div class="egastos__empty">
            @if (store.gastos().length === 0) {
              <div class="egastos__empty-illustration">
                <svg viewBox="0 0 80 80" fill="none" width="80" height="80">
                  <circle cx="40" cy="40" r="40" fill="rgba(244,63,94,0.08)"/>
                  <circle cx="40" cy="40" r="28" fill="rgba(244,63,94,0.10)"/>
                  <rect x="26" y="28" width="28" height="24" rx="3" stroke="rgba(244,63,94,0.6)" stroke-width="2"/>
                  <path d="M30 34h20M30 38h14M30 42h10" stroke="rgba(244,63,94,0.5)" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </div>
              <div class="egastos__empty-title">Aún no hay gastos registrados</div>
              <div class="egastos__empty-sub">Presiona <strong>"Agregar Gasto"</strong> para registrar tu primer egreso</div>
            } @else {
              <div class="egastos__empty-title">Sin resultados para este filtro</div>
              <div class="egastos__empty-sub">Intenta con otros términos o cambia la categoría</div>
            }
          </div>
        } @else {
          @for (row of filtered(); track row.id; let i = $index) {
            <div class="egastos__table-row">
              <div class="egastos__table-date">{{ formatDate(row.fecha) }}</div>
              <div class="egastos__table-proveedor">{{ row.proveedor }}</div>
              <div class="egastos__table-concepto">{{ row.concepto }}</div>
              <div>
                <span class="egastos__cat-tag" [style.background]="colorOf(row.categoria) + '22'" [style.color]="colorOf(row.categoria)">
                  {{ row.categoria }}
                </span>
              </div>
              <div class="egastos__table-monto">-{{ cfg.formatMonto(row.monto) }}</div>
              <div class="egastos__table-btns">
                <button class="egastos__icon-btn" (click)="openEdit(row)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button class="egastos__icon-btn egastos__icon-btn--danger" (click)="confirmDelete(row.id)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
              </div>
            </div>
          }
        }
      </app-empresa-section-card>

      <!-- Add/Edit Modal -->
      @if (showModal()) {
        <div class="egastos__backdrop" (click)="closeModal()">
          <div class="egastos__modal" (click)="$event.stopPropagation()">
            <div class="egastos__modal-header">
              <h2>{{ editId() ? 'Editar Gasto' : 'Agregar Gasto' }}</h2>
              <button class="egastos__modal-close" (click)="closeModal()">×</button>
            </div>
            <div class="egastos__modal-body">
              <div class="egastos__field"><label>¿A quién le pagaste?</label><input [(ngModel)]="form().proveedor" placeholder="Nombre del proveedor" class="egastos__input"/></div>
              <div class="egastos__field"><label>¿Para qué fue el gasto?</label><input [(ngModel)]="form().concepto" placeholder="Ej: Renta, Publicidad..." class="egastos__input"/></div>
              <div class="egastos__field"><label>¿Cuánto pagaste?</label><input [(ngModel)]="form().monto" type="number" placeholder="0.00" class="egastos__input"/></div>
              <div class="egastos__field"><label>¿Cuándo fue?</label><input [(ngModel)]="form().fecha" type="date" class="egastos__input"/></div>
              <div class="egastos__field">
                <label>Categoría</label>
                <select [(ngModel)]="form().categoria" class="egastos__input">
                  @for (c of categorias; track c) { <option [value]="c">{{ c }}</option> }
                </select>
              </div>
              @if (store.cuentas().length > 0) {
                <div class="egastos__field">
                  <label>Cuenta de origen</label>
                  <select [(ngModel)]="form().cuentaId" class="egastos__input">
                    <option value="">Sin asignar a cuenta</option>
                    @for (c of store.cuentas(); track c.id) { <option [value]="c.id">{{ c.nombre }}</option> }
                  </select>
                </div>
              }
              <div class="egastos__modal-actions">
                <button class="egastos__btn-sec" (click)="closeModal()">Cancelar</button>
                <button class="egastos__btn-danger-solid" (click)="save()">{{ editId() ? 'Guardar Cambios' : 'Guardar Gasto' }}</button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Delete confirm -->
      @if (deleteTarget()) {
        <div class="egastos__backdrop" (click)="deleteTarget.set(null)">
          <div class="egastos__modal" style="max-width:380px" (click)="$event.stopPropagation()">
            <div class="egastos__modal-header">
              <h2>Eliminar Gasto</h2>
              <button class="egastos__modal-close" (click)="deleteTarget.set(null)">×</button>
            </div>
            <div class="egastos__modal-body">
              <p style="color:var(--hb-e-text-sec);font-size:14px;margin:0 0 18px">¿Estás seguro? Esta acción no se puede deshacer.</p>
              <div class="egastos__modal-actions">
                <button class="egastos__btn-sec" (click)="deleteTarget.set(null)">Cancelar</button>
                <button class="egastos__btn-danger-solid" (click)="doDelete()">Sí, eliminar</button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .egastos { display: flex; flex-direction: column; gap: 24px; font-family: 'Inter', sans-serif; }
    .egastos__header { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; }
    .egastos__title  { color:var(--hb-e-text); font-size:26px; font-weight:700; margin:0; letter-spacing:-0.02em; }
    .egastos__sub    { color:var(--hb-e-text-sec); font-size:14px; margin:4px 0 0; }

    .egastos__add-btn {
      display:inline-flex; align-items:center; gap:8px;
      background:var(--hb-e-danger-dim); border:1px solid rgba(244,63,94,0.30);
      border-radius:12px; padding:11px 20px; cursor:pointer;
      color:var(--hb-e-danger); font-size:14px; font-weight:600; font-family:'Inter',sans-serif;
    }

    .egastos__summary-grid {
      display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:14px;
    }
    .egastos__summary-card {
      display:flex; align-items:center; gap:14px;
      border:1px solid var(--hb-e-card-border); border-radius:16px; padding:18px 20px;
      background:var(--hb-e-surface);
    }
    .egastos__card-icon {
      width:40px; height:40px; border-radius:12px; flex-shrink:0;
      display:flex; align-items:center; justify-content:center;
    }
    .egastos__card-info { display:flex; flex-direction:column; gap:3px; min-width:0; }
    .egastos__summary-label { color:var(--hb-e-text-muted); font-size:12px; font-family:'Inter',sans-serif; white-space:nowrap; }
    .egastos__summary-value { font-weight:700; font-size:20px; font-family:'Inter',sans-serif; }

    .egastos__charts-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px;
      @media(max-width:900px){ grid-template-columns:1fr; }
    }

    .egastos__pie-wrap {
      padding:16px; height:220px; display:flex; align-items:center; justify-content:center;
      canvas { max-height:200px; }
    }

    .egastos__cat-row { padding:13px 22px; border-bottom:1px solid var(--hb-e-border); }
    .egastos__cat-top { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
    .egastos__cat-left { display:flex; align-items:center; gap:8px; }
    .egastos__cat-dot { width:10px; height:10px; border-radius:3px; display:inline-block; flex-shrink:0; }
    .egastos__cat-name { color:var(--hb-e-text); font-size:14px; font-weight:500; font-family:'Inter',sans-serif; }
    .egastos__cat-warn { color:var(--hb-e-warning); font-size:11px; display:flex; align-items:center; gap:2px; }
    .egastos__cat-right { display:flex; gap:12px; align-items:center; }
    .egastos__cat-pct { color:var(--hb-e-text-muted); font-size:12px; font-family:'Inter',sans-serif; }
    .egastos__cat-amount { color:var(--hb-e-text); font-weight:600; font-size:14px; font-family:'Inter',sans-serif; }
    .egastos__cat-bar { height:5px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden; }
    .egastos__cat-bar-fill { height:100%; border-radius:3px; transition:width 0.5s ease; }

    /* Table */
    .egastos__filters { display:flex; gap:10px; flex-wrap:wrap; }
    .egastos__search-wrap { position:relative; }
    .egastos__search-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--hb-e-text-muted); }
    .egastos__search {
      background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border);
      border-radius:9px; padding:7px 12px 7px 28px; color:var(--hb-e-text);
      font-size:13px; outline:none; width:180px; font-family:'Inter',sans-serif;
    }
    .egastos__select {
      background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border);
      border-radius:9px; padding:7px 12px; color:var(--hb-e-text); font-size:13px; cursor:pointer; outline:none; font-family:'Inter',sans-serif;
    }

    .egastos__table-head {
      display:grid; grid-template-columns:120px 1fr 1fr 110px 110px 80px;
      padding:10px 24px;
      background:rgba(255,255,255,0.02); border-bottom:1px solid var(--hb-e-border);
      color:var(--hb-e-text-muted); font-size:11px; font-weight:600; letter-spacing:0.06em; text-transform:uppercase; font-family:'Inter',sans-serif;
    }

    .egastos__table-row {
      display:grid; grid-template-columns:120px 1fr 1fr 110px 110px 80px;
      padding:13px 24px; border-bottom:1px solid var(--hb-e-border);
      align-items:center; transition:background 0.15s;
      &:hover { background:rgba(255,255,255,0.02); }
      &:last-child { border-bottom:none; }
    }

    .egastos__table-date     { color:var(--hb-e-text-sec); font-size:13px; font-family:'Inter',sans-serif; }
    .egastos__table-proveedor{ color:var(--hb-e-text); font-size:14px; font-weight:500; font-family:'Inter',sans-serif; }
    .egastos__table-concepto { color:var(--hb-e-text-sec); font-size:13px; font-family:'Inter',sans-serif; }
    .egastos__table-monto    { color:var(--hb-e-danger); font-size:15px; font-weight:700; font-family:'Inter',sans-serif; }
    .egastos__table-btns     { display:flex; gap:6px; }

    .egastos__cat-tag { border-radius:6px; padding:3px 8px; font-size:11px; font-weight:600; font-family:'Inter',sans-serif; }

    .egastos__icon-btn {
      background:transparent; border:1px solid var(--hb-e-border);
      border-radius:7px; padding:5px 8px; cursor:pointer; color:var(--hb-e-text-sec);
      display:flex; align-items:center; justify-content:center;
      &--danger { border-color:rgba(244,63,94,0.20); color:var(--hb-e-danger); }
    }

    .egastos__empty { padding:48px 24px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px; }
    .egastos__empty-illustration { margin-bottom:8px; }
    .egastos__empty-title { color:var(--hb-e-text); font-weight:600; font-size:16px; font-family:'Inter',sans-serif; }
    .egastos__empty-sub   { color:var(--hb-e-text-muted); font-size:13px; font-family:'Inter',sans-serif; strong { color:var(--hb-e-text-sec); } }

    /* Modal */
    .egastos__backdrop { position:fixed; inset:0; z-index:1000; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:24px; }
    .egastos__modal { background:var(--hb-e-modal-bg); border:1px solid var(--hb-e-card-border); border-radius:20px; width:100%; max-width:480px; max-height:90vh; overflow:auto; box-shadow:0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(var(--hb-e-primary-rgb),0.20); }
    .egastos__modal-header { display:flex; justify-content:space-between; align-items:center; padding:24px 28px 20px; border-bottom:1px solid var(--hb-e-border);
      h2 { color:var(--hb-e-text); margin:0; font-size:18px; font-family:'Inter',sans-serif; }
    }
    .egastos__modal-close { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:8px; cursor:pointer; color:var(--hb-e-text-sec); width:32px; height:32px; display:flex; align-items:center; justify-content:center; font-size:20px; }
    .egastos__modal-body { padding:28px; display:flex; flex-direction:column; gap:16px; }
    .egastos__field { display:flex; flex-direction:column; gap:6px;
      label { color:var(--hb-e-text-sec); font-size:13px; font-weight:500; font-family:'Inter',sans-serif; }
    }
    .egastos__input { background:var(--hb-e-surface-active); border:1px solid var(--hb-e-border); border-radius:10px; padding:10px 14px; color:var(--hb-e-text); font-size:14px; outline:none; width:100%; box-sizing:border-box; font-family:'Inter',sans-serif;
      &:focus { border-color:rgba(var(--hb-e-primary-rgb),0.40); }
    }
    .egastos__modal-actions { display:flex; gap:10px; margin-top:4px; }
    .egastos__btn-sec { flex:1; background:transparent; border:1px solid var(--hb-e-card-border-action); border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-text); font-size:14px; font-weight:600; font-family:'Inter',sans-serif; }
    .egastos__btn-danger-solid { flex:2; background:var(--hb-e-danger-dim); border:1px solid rgba(244,63,94,0.30); border-radius:12px; padding:11px; cursor:pointer; color:var(--hb-e-danger); font-size:14px; font-weight:600; font-family:'Inter',sans-serif; }
  `],
})
export class EmpresaGastosComponent implements AfterViewInit, OnDestroy {
  @ViewChild('pieChart') pieChartRef!: ElementRef<HTMLCanvasElement>;

  store       = inject(EmpresaStoreService);
  cfg         = inject(EmpresaConfigService);
  showModal   = signal(false);
  editId      = signal<string | null>(null);
  deleteTarget = signal<string | null>(null);
  search      = '';
  filterCat   = '';
  form        = signal<GastoForm>({ ...EMPTY_FORM });
  categorias  = CATEGORIAS_GASTO;
  formatDate  = formatDate;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private pieChart?: Chart<any>;

  summaryCards = computed(() => {
    const gastos = this.store.gastos();
    const total  = gastos.reduce((s, g) => s + g.monto, 0);
    const max    = gastos.length ? Math.max(...gastos.map(g => g.monto)) : 0;
    return [
      { label: 'Total gastado',  value: this.cfg.formatMonto(total), color: 'var(--hb-e-danger)',   iconBg: 'rgba(244,63,94,0.12)' },
      { label: 'Mayor gasto',    value: this.cfg.formatMonto(max),   color: '#f59e0b',               iconBg: 'rgba(245,158,11,0.12)' },
      { label: 'Categorías',     value: String(this.store.gastosCategoriasEsteMes().length || CATEGORIAS_GASTO.length), color: 'var(--hb-e-primary)', iconBg: 'rgba(var(--hb-e-primary-rgb),0.12)' },
      { label: 'Transacciones',  value: String(gastos.length), color: '#a855f7',               iconBg: 'rgba(168,85,247,0.12)' },
    ];
  });

  filtered = computed(() => {
    const q = this.search.toLowerCase();
    return this.store.gastos().filter(g => {
      const matchQ = !q || g.proveedor.toLowerCase().includes(q) || g.concepto.toLowerCase().includes(q) || g.categoria.toLowerCase().includes(q);
      const matchC = !this.filterCat || g.categoria === this.filterCat;
      return matchQ && matchC;
    });
  });

  colorOf(cat: CategoriaGasto): string { return COLORES_CATEGORIA[cat] ?? '#6B7280'; }

  ngAfterViewInit(): void { this.buildPie(); }

  private buildPie(): void {
    if (!this.pieChartRef?.nativeElement) return;
    const cats = this.store.gastosCategoriasEsteMes();
    if (!cats.length) return;
    this.pieChart?.destroy();
    this.pieChart = new Chart(this.pieChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: cats.map(c => c.name),
        datasets: [{
          data: cats.map(c => c.value),
          backgroundColor: cats.map(c => c.color),
          borderWidth: 2,
          borderColor: '#000',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        // @ts-ignore
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A0A0A',
            borderColor: 'rgba(255,216,169,0.18)',
            borderWidth: 1,
            titleColor: '#A1A1B5',
            bodyColor: '#F5F5F5',
            callbacks: { label: (ctx: import('chart.js').TooltipItem<'doughnut'>) => ` ${ctx.label}: ${ctx.parsed}%` },
          },
        },
      },
    });
  }

  openModal(): void { this.editId.set(null); this.form.set({ ...EMPTY_FORM }); this.showModal.set(true); }

  openEdit(g: Gasto): void {
    this.editId.set(g.id);
    this.form.set({ fecha: g.fecha, proveedor: g.proveedor, concepto: g.concepto, monto: String(g.monto), categoria: g.categoria, cuentaId: g.cuentaId });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  save(): void {
    const f = this.form();
    if (!f.proveedor.trim() || !f.concepto.trim() || !f.monto || !f.fecha) return;
    const data = { fecha: f.fecha, proveedor: f.proveedor, concepto: f.concepto, monto: parseFloat(f.monto), categoria: f.categoria, cuentaId: f.cuentaId };
    if (this.editId()) { this.store.updateGasto(this.editId()!, data); }
    else               { this.store.addGasto(data); }
    this.closeModal();
  }

  confirmDelete(id: string): void { this.deleteTarget.set(id); }

  doDelete(): void {
    if (this.deleteTarget()) { this.store.deleteGasto(this.deleteTarget()!); this.deleteTarget.set(null); }
  }

  ngOnDestroy(): void { this.pieChart?.destroy(); }
}
