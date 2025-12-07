import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DashboardSidebarComponent],
  template: `
    <div class="dashboard-layout">
      <app-dashboard-sidebar
        [collapsed]="sidebarCollapsed()"
        [items]="sidebarItems"
        (onToggle)="onSidebarToggle($event)"
        (onLogout)="onLogout()"
      ></app-dashboard-sidebar>
      <div class="dashboard-main" [class.sidebar-collapsed]="sidebarCollapsed()">
        <div class="dashboard-header">
          <h1 class="text-2xl font-bold text-[#FFD8A9]">Configuración</h1>
          <p class="text-[#F9F9F9]/60 text-sm mt-1">Ajusta preferencias básicas de tu perfil</p>
        </div>
        <div class="dashboard-content">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-8 max-w-3xl">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-medium mb-2 text-[#FFD8A9]">Nombre (visual)</label>
                <input
                  type="text"
                  formControlName="nombre"
                  class="w-full px-4 py-3 rounded-xl bg-[#1C1C1C]/70 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/30"
                  placeholder="Nombre a mostrar"
                />
              </div>
              <div>
                <label class="block text-sm font-medium mb-2 text-[#FFD8A9]">Idioma</label>
                <select
                  formControlName="idioma"
                  class="w-full px-4 py-3 rounded-xl bg-[#1C1C1C]/70 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/30"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-2 text-[#FFD8A9]">Tema</label>
                <select
                  formControlName="tema"
                  class="w-full px-4 py-3 rounded-xl bg-[#1C1C1C]/70 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/30"
                >
                  <option value="auto">Automático</option>
                  <option value="light">Claro</option>
                  <option value="dark">Oscuro</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-2 text-[#FFD8A9]">Formato Fecha</label>
                <select
                  formControlName="formatoFecha"
                  class="w-full px-4 py-3 rounded-xl bg-[#1C1C1C]/70 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/30"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium mb-2 text-[#FFD8A9]">Zona Horaria</label>
                <input
                  type="text"
                  formControlName="timezone"
                  class="w-full px-4 py-3 rounded-xl bg-[#1C1C1C]/70 border border-[#FFD8A9]/20 text-[#F9F9F9] focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/30"
                  placeholder="Ej: America/Bogota"
                />
              </div>
              <div class="flex items-center gap-3 mt-6">
                <input
                  type="checkbox"
                  formControlName="primeraVez"
                  class="w-5 h-5 rounded border-[#FFD8A9]/30 bg-[#1C1C1C] text-[#FFD8A9] focus:ring-[#FFD8A9]"
                />
                <span class="text-sm text-[#F9F9F9]/70"
                  >Mostrar asistencia para usuarios nuevos</span
                >
              </div>
            </div>
            <div class="pt-2 flex gap-4">
              <button
                type="submit"
                class="px-6 py-3 rounded-xl bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 transition-all"
              >
                Guardar Cambios
              </button>
              <button
                type="button"
                (click)="onReset()"
                class="px-6 py-3 rounded-xl border border-[#FFD8A9]/30 text-[#FFD8A9] hover:bg-[#FFD8A9]/10 transition-all"
              >
                Restablecer
              </button>
            </div>
          </form>
          <div class="mt-12 text-xs text-[#F9F9F9]/40">
            Configuración almacenada localmente (localStorage) temporal.
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .dashboard-header {
        @apply bg-[#111111]/80 backdrop-blur-lg border-b border-[#FFD8A9]/15 px-8 py-5 sticky top-0 z-30;
      }
      .dashboard-layout {
        @apply min-h-screen bg-gradient-to-br from-[#0F0F0F] via-[#1C1C1C] to-[#0F0F0F];
      }
      .dashboard-main {
        @apply transition-all duration-300 ease-in-out;
        margin-left: 280px;
      }
      .dashboard-main.sidebar-collapsed {
        margin-left: 80px;
      }
      .dashboard-content {
        @apply p-8;
      }
    `,
  ],
})
export class SettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  sidebarCollapsed = signal<boolean>(false);
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/metas' },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  form = this.fb.group({
    nombre: [''],
    idioma: ['es'],
    tema: ['auto'],
    formatoFecha: ['DD/MM/YYYY'],
    timezone: ['America/Bogota'],
    primeraVez: [true],
  });

  ngOnInit(): void {
    const user = this.auth.getCurrentUser();
    if (user?.nombreCompleto) {
      this.form.patchValue({ nombre: user.nombreCompleto });
    }
    const stored = localStorage.getItem('hb_settings');
    if (stored) {
      try {
        this.form.patchValue(JSON.parse(stored));
      } catch {}
    }
  }

  onSubmit(): void {
    localStorage.setItem('hb_settings', JSON.stringify(this.form.value));
  }

  onReset(): void {
    localStorage.removeItem('hb_settings');
    this.form.reset({
      nombre: '',
      idioma: 'es',
      tema: 'auto',
      formatoFecha: 'DD/MM/YYYY',
      timezone: 'America/Bogota',
      primeraVez: true,
    });
  }

  onSidebarToggle(v: boolean): void {
    this.sidebarCollapsed.set(v);
  }
  onLogout(): void {
    this.auth.logout();
  }
}
