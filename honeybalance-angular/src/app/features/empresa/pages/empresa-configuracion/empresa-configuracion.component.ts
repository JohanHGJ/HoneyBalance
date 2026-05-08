import { Component, signal, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService, NegocioConfig, MonedaConfig } from '../../services/empresa-config.service';

type ConfigTab = 'negocio' | 'moneda';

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
    key: 'moneda',
    label: 'Moneda y Formato',
    icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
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
  template: `
    <div class="cfg-page">
      <div class="cfg-header">
        <h1 class="cfg-title">Configuración</h1>
        <p class="cfg-sub">Personaliza tu espacio empresarial</p>
      </div>

      <div class="cfg-layout">
        <!-- Left nav -->
        <nav class="cfg-nav">
          @for (tab of tabs; track tab.key) {
            <button
              class="cfg-nav-item"
              [class.cfg-nav-item--active]="tabActivo() === tab.key"
              (click)="tabActivo.set(tab.key)"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                width="17"
                height="17"
              >
                <path [attr.d]="tab.icon" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              {{ tab.label }}
            </button>
          }
        </nav>

        <!-- Tab content -->
        <div class="cfg-content">
          <!-- Mi Negocio -->
          @if (tabActivo() === 'negocio') {
            <div class="cfg-section">
              <div class="cfg-avatar-row">
                <div class="cfg-avatar">{{ (negocio.nombre || 'N')[0].toUpperCase() }}</div>
                <div>
                  <div class="cfg-avatar-name">{{ negocio.nombre || 'Mi Empresa' }}</div>
                  <div class="cfg-avatar-type">{{ negocio.tipo || 'Empresa' }}</div>
                </div>
              </div>

              <div class="cfg-grid-2">
                <div class="cfg-field">
                  <label>Nombre del negocio</label>
                  <input [(ngModel)]="negocio.nombre" placeholder="Mi Empresa S.A." />
                </div>
                <div class="cfg-field">
                  <label>Tipo de empresa</label>
                  <select [(ngModel)]="negocio.tipo">
                    <option>SAS</option>
                    <option>S.A.</option>
                    <option>Ltda.</option>
                    <option>Persona natural</option>
                    <option>Otro</option>
                  </select>
                </div>
                <div class="cfg-field">
                  <label>RFC / NIT</label>
                  <input [(ngModel)]="negocio.rfc" placeholder="NIT o RFC" />
                </div>
                <div class="cfg-field">
                  <label>País</label>
                  <input [(ngModel)]="negocio.pais" placeholder="México" />
                </div>
                <div class="cfg-field">
                  <label>Ciudad</label>
                  <input [(ngModel)]="negocio.ciudad" placeholder="Ciudad de México" />
                </div>
                <div class="cfg-field">
                  <label>Teléfono</label>
                  <input [(ngModel)]="negocio.tel" placeholder="+52 55 0000 0000" />
                </div>
                <div class="cfg-field">
                  <label>Sitio web</label>
                  <input [(ngModel)]="negocio.web" placeholder="www.miempresa.com" />
                </div>
                <div class="cfg-field">
                  <label>Correo</label>
                  <input [(ngModel)]="negocio.correo" placeholder="hola@miempresa.com" />
                </div>
              </div>

              <div class="cfg-field" style="margin-top:4px">
                <label>Descripción del negocio</label>
                <textarea
                  [(ngModel)]="negocio.desc"
                  rows="3"
                  placeholder="¿A qué se dedica tu empresa?"
                ></textarea>
              </div>

              <div class="cfg-plan-card">
                <div>
                  <div class="cfg-plan-label">Plan actual</div>
                  <div class="cfg-plan-name">HoneyBalance Pro</div>
                </div>
                <span class="cfg-plan-badge">Activo</span>
              </div>

              @if (guardadoExito()) {
                <div class="cfg-success-toast">✓ Cambios guardados correctamente</div>
              }
              <div class="cfg-actions">
                <button class="cfg-btn-save" (click)="guardarNegocio()">Guardar cambios</button>
              </div>
            </div>
          }

          <!-- Moneda -->
          @if (tabActivo() === 'moneda') {
            <div class="cfg-section">
              <div class="cfg-field">
                <label>Moneda principal</label>
                <select [(ngModel)]="monedaSel">
                  @for (m of monedas; track m.code) {
                    <option [value]="m.code">{{ m.label }}</option>
                  }
                </select>
              </div>
              <div class="cfg-field">
                <label>Formato regional</label>
                <select [(ngModel)]="localeSel">
                  <option value="es-MX">Español (México)</option>
                  <option value="es-CO">Español (Colombia)</option>
                  <option value="es-AR">Español (Argentina)</option>
                  <option value="en-US">English (US)</option>
                </select>
              </div>
              <div class="cfg-toggles">
                <div class="cfg-toggle-row">
                  <div>
                    <div class="cfg-toggle-label">Mostrar centavos</div>
                    <div class="cfg-toggle-sub">Incluye decimales en montos</div>
                  </div>
                  <button
                    class="cfg-toggle-btn"
                    [class.cfg-toggle-btn--on]="showCents"
                    (click)="showCents = !showCents"
                  >
                    <span class="cfg-toggle-knob"></span>
                  </button>
                </div>
                <div class="cfg-toggle-row">
                  <div>
                    <div class="cfg-toggle-label">Mostrar símbolo de moneda</div>
                    <div class="cfg-toggle-sub">Muestra $, COP, USD, etc.</div>
                  </div>
                  <button
                    class="cfg-toggle-btn"
                    [class.cfg-toggle-btn--on]="showSymbol"
                    (click)="showSymbol = !showSymbol"
                  >
                    <span class="cfg-toggle-knob"></span>
                  </button>
                </div>
              </div>
              <div class="cfg-preview-money">
                <span class="cfg-preview-label">Vista previa</span>
                <span class="cfg-preview-val">{{ previewMonto() }}</span>
              </div>
              @if (guardadoExito()) {
                <div class="cfg-success-toast">✓ Cambios guardados correctamente</div>
              }
              <div class="cfg-actions">
                <button class="cfg-btn-save" (click)="guardarMoneda()">Guardar cambios</button>
              </div>
            </div>
          }

        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cfg-page {
        padding: 0;
        font-family: 'Inter', sans-serif;
        max-width: 1000px;
      }
      .cfg-header {
        margin-bottom: 28px;
      }
      .cfg-title {
        font-size: 22px;
        font-weight: 700;
        color: var(--hb-e-text);
        margin: 0 0 4px;
      }
      .cfg-sub {
        font-size: 14px;
        color: var(--hb-e-text-muted);
        margin: 0;
      }

      .cfg-layout {
        display: grid;
        grid-template-columns: 220px 1fr;
        gap: 24px;
      }

      /* Left nav */
      .cfg-nav {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .cfg-nav-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--hb-e-text-sec);
        font-size: 13px;
        font-weight: 500;
        font-family: 'Inter', sans-serif;
        cursor: pointer;
        text-align: left;
        transition: all 0.15s;
        &:hover {
          background: var(--hb-e-surface-active);
          color: var(--hb-e-text);
        }
        &--active {
          background: var(--hb-e-primary-dim);
          border-color: rgba(var(--hb-e-primary-rgb), 0.25);
          color: var(--hb-e-primary);
          font-weight: 600;
        }
      }

      /* Content */
      .cfg-content {
        background: var(--hb-e-surface);
        border: 1px solid var(--hb-e-card-border);
        border-radius: 16px;
        padding: 24px;
        min-height: 400px;
      }
      .cfg-section {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      /* Fields */
      .cfg-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        label {
          font-size: 12px;
          font-weight: 600;
          color: var(--hb-e-text-muted);
        }
        input,
        select,
        textarea {
          padding: 12px 16px;
          border-radius: 10px;
          border: 1px solid var(--hb-e-border);
          background: var(--hb-e-bg);
          color: var(--hb-e-text);
          font-size: 14px;
          font-family: 'Inter', sans-serif;
          outline: none;
          resize: none;
          transition: border-color 160ms ease, box-shadow 160ms ease;
          &:focus {
            border-color: var(--hb-e-primary);
            box-shadow: 0 0 0 3px rgba(255, 216, 169, 0.16);
          }
          option {
            background: var(--hb-e-surface);
          }
        }
      }
      .cfg-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }

      /* Avatar row */
      .cfg-avatar-row {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .cfg-avatar {
        width: 56px;
        height: 56px;
        border-radius: 16px;
        flex-shrink: 0;
        background: linear-gradient(135deg, #f59e0b, #f97316);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        font-weight: 700;
        color: #fff;
      }
      .cfg-avatar-name {
        font-size: 16px;
        font-weight: 700;
        color: var(--hb-e-text);
      }
      .cfg-avatar-type {
        font-size: 12px;
        color: var(--hb-e-text-muted);
        margin-top: 2px;
      }

      /* Plan card */
      .cfg-plan-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 16px;
        border-radius: 12px;
        background: var(--hb-e-primary-dim);
        border: 1px solid rgba(var(--hb-e-primary-rgb), 0.2);
      }
      .cfg-plan-label {
        font-size: 11px;
        color: var(--hb-e-primary);
        font-weight: 500;
      }
      .cfg-plan-name {
        font-size: 15px;
        font-weight: 700;
        color: var(--hb-e-primary);
      }
      .cfg-plan-badge {
        background: var(--hb-e-success-dim);
        color: var(--hb-e-success);
        border-radius: 8px;
        padding: 3px 10px;
        font-size: 12px;
        font-weight: 600;
      }

      /* Toggles */
      .cfg-toggles {
        display: flex;
        flex-direction: column;
        gap: 0;
      }
      .cfg-toggle-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 0;
        border-bottom: 1px solid var(--hb-e-border);
        &:last-child {
          border-bottom: none;
        }
      }
      .cfg-toggle-label {
        font-size: 14px;
        font-weight: 500;
        color: var(--hb-e-text);
      }
      .cfg-toggle-sub {
        font-size: 12px;
        color: var(--hb-e-text-muted);
        margin-top: 2px;
      }
      .cfg-toggle-btn {
        width: 44px;
        height: 24px;
        border-radius: 12px;
        border: none;
        background: var(--hb-e-border);
        cursor: pointer;
        position: relative;
        transition: background 0.2s;
        flex-shrink: 0;
        &--on {
          background: var(--hb-e-primary);
        }
      }
      .cfg-toggle-knob {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #fff;
        transition: transform 0.2s;
      }
      .cfg-toggle-btn--on .cfg-toggle-knob {
        transform: translateX(20px);
      }

      /* Money preview */
      .cfg-preview-money {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: var(--hb-e-bg);
        border: 1px solid var(--hb-e-border);
        border-radius: 10px;
      }
      .cfg-preview-label {
        font-size: 12px;
        color: var(--hb-e-text-muted);
      }
      .cfg-preview-val {
        font-size: 18px;
        font-weight: 700;
        color: var(--hb-e-primary);
        font-family: 'Inter', sans-serif;
      }

      /* Success toast */
      .cfg-success-toast {
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.5);
        border-radius: 10px;
        padding: 10px 16px;
        font-size: 13px;
        color: #6ee7b7;
      }

      /* Actions */
      .cfg-actions {
        display: flex;
        justify-content: flex-end;
      }
      .cfg-btn-save {
        padding: 12px 24px;
        border-radius: 10px;
        background: var(--hb-e-primary);
        color: #000;
        font-size: 14px;
        font-weight: 600;
        font-family: 'Inter', sans-serif;
        border: none;
        cursor: pointer;
        transition: opacity 0.15s;
        &:hover {
          opacity: 0.85;
        }
      }
    `,
  ],
})
export class EmpresaConfiguracionComponent implements OnInit {
  readonly cfgSvc = inject(EmpresaConfigService);

  readonly tabs = TABS;
  readonly monedas = MONEDAS;

  tabActivo = signal<ConfigTab>('negocio');
  guardadoExito = signal(false);

  // Copia local del formulario (borrador hasta que el usuario guarda)
  negocio: NegocioConfig = { nombre: '', tipo: 'SAS', rfc: '', pais: 'México', ciudad: '', tel: '', web: '', correo: '', desc: '' };
  monedaSel = 'MXN';
  localeSel = 'es-MX';
  showCents = false;
  showSymbol = true;

  ngOnInit(): void {
    // Precargar formulario desde el servicio (fuente única de verdad)
    const n = this.cfgSvc.negocio();
    this.negocio = { ...n };

    const m = this.cfgSvc.moneda();
    this.monedaSel = m.monedaSel;
    this.localeSel = m.localeSel;
    this.showCents = m.showCents;
    this.showSymbol = m.showSymbol;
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
