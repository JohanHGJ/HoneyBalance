/**
 * @fileoverview Componente de Configuración
 * @description Panel de configuración completo con menú lateral
 * Incluye: Perfil, Preferencias, Notificaciones, Seguridad y Privacidad
 */

import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';

// Interfaces para las secciones de configuración
interface SettingsSection {
  id: string;
  label: string;
  icon: string;
}

interface Currency {
  code: string;
  symbol: string;
  name: string;
}

interface Theme {
  id: string;
  label: string;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DashboardSidebarComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  @ViewChild('avatarInput') avatarInput!: ElementRef<HTMLInputElement>;

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  user = signal<any>(null);
  // Estado del sidebar principal
  sidebarCollapsed = signal<boolean>(false);

  // Sección activa del menú de configuración
  activeSection = signal<string>('profile');

  // Estado del avatar
  avatarHovered = signal<boolean>(false);
  userAvatar = signal<string | null>(null);
  userEmail = signal<string>('usuario@ejemplo.com');

  // Toast de notificaciones
  showToast = signal<boolean>(false);
  toastMessage = signal<string>('');

  // Sidebar items - Menú de navegación lateral (con settings activo)
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    {
      id: 'transactions',
      label: 'Transacciones',
      icon: 'receipt',
      route: '/dashboard/transacciones',
    },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/metas' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  // Secciones del menú de configuración
  settingsSections: SettingsSection[] = [
    {
      id: 'profile',
      label: 'Perfil',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
      </svg>`,
    },
    {
      id: 'preferences',
      label: 'Preferencias',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>
      </svg>`,
    },
    {
      id: 'notifications',
      label: 'Notificaciones',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
      </svg>`,
    },
    {
      id: 'security',
      label: 'Seguridad',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
      </svg>`,
    },
    {
      id: 'privacy',
      label: 'Datos y privacidad',
      icon: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"></path>
      </svg>`,
    },
  ];

  // Opciones de moneda
  currencies: Currency[] = [
    { code: 'COP', symbol: '$', name: 'Peso Colombiano' },
    { code: 'USD', symbol: '$', name: 'Dólar Estadounidense' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'MXN', symbol: '$', name: 'Peso Mexicano' },
    { code: 'ARS', symbol: '$', name: 'Peso Argentino' },
    { code: 'PEN', symbol: 'S/', name: 'Sol Peruano' },
    { code: 'CLP', symbol: '$', name: 'Peso Chileno' },
  ];

  // Opciones de tema
  themes: Theme[] = [
    { id: 'dark', label: 'Oscuro' },
    { id: 'light', label: 'Claro' },
    { id: 'auto', label: 'Auto' },
  ];

  // Formulario de Perfil
  profileForm = this.fb.group({
    nombreCompleto: ['', [Validators.required, Validators.minLength(2)]],
    username: [''],
    email: ['', [Validators.required, Validators.email]],
  });

  // Formulario de Preferencias
  preferencesForm = this.fb.group({
    moneda: ['COP'],
    idioma: ['es'],
    tema: ['dark'],
    formatoFecha: ['DD/MM/YYYY'],
  });

  // Formulario de Notificaciones
  notificationsForm = this.fb.group({
    nuevasTransacciones: [true],
    alertasGastos: [true],
    resumenSemanal: [false],
    progresoMetas: [true],
    metasProximas: [true],
  });

  ngOnInit(): void {
    this.loadUserData();
    this.loadSavedSettings();
  }

  /**
   * Carga los datos del usuario actual
   */
  private loadUserData(): void {
    const user = this.auth.getCurrentUser();
    if (user) {
      this.user.set(user);
      this.profileForm.patchValue({
        nombreCompleto: user.nombreCompleto || '',
        email: user.correo || '',
      });
      this.userEmail.set(user.correo || 'usuario@ejemplo.com');

      // Cargar avatar guardado
      const savedAvatar = localStorage.getItem('hb_user_avatar');
      if (savedAvatar) {
        this.userAvatar.set(savedAvatar);
      }
    }
  }

  /**
   * Carga la configuración guardada desde localStorage
   */
  private loadSavedSettings(): void {
    // Cargar perfil
    const savedProfile = localStorage.getItem('hb_profile');
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile);
        this.profileForm.patchValue(profile);
      } catch {}
    }

    // Cargar preferencias
    const savedPreferences = localStorage.getItem('hb_preferences');
    if (savedPreferences) {
      try {
        const preferences = JSON.parse(savedPreferences);
        this.preferencesForm.patchValue(preferences);
      } catch {}
    }

    // Cargar notificaciones
    const savedNotifications = localStorage.getItem('hb_notifications');
    if (savedNotifications) {
      try {
        const notifications = JSON.parse(savedNotifications);
        this.notificationsForm.patchValue(notifications);
      } catch {}
    }
  }

  /**
   * Obtiene las iniciales del nombre del usuario
   */
  getInitials(name?: string): string {
    const nombreCompleto = name || this.profileForm.controls.nombreCompleto.value || '';
    if (!nombreCompleto) return 'U';
    const parts = nombreCompleto.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return nombreCompleto.substring(0, 2).toUpperCase();
  }

  /**
   * Selecciona una sección del menú de configuración
   */
  selectSection(sectionId: string): void {
    this.activeSection.set(sectionId);
  }

  /**
   * Dispara el input de archivo para subir avatar
   */
  triggerAvatarUpload(): void {
    this.avatarInput.nativeElement.click();
  }

  /**
   * Maneja el cambio de avatar
   */
  onAvatarChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();

      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.userAvatar.set(result);
        localStorage.setItem('hb_user_avatar', result);
        this.showNotification('Foto de perfil actualizada');
      };

      reader.readAsDataURL(file);
    }
  }

  /**
   * Elimina el avatar actual
   */
  removeAvatar(): void {
    this.userAvatar.set(null);
    localStorage.removeItem('hb_user_avatar');
    this.showNotification('Foto de perfil eliminada');
  }

  /**
   * Guarda los cambios del perfil
   */
  saveProfile(): void {
    if (this.profileForm.valid) {
      localStorage.setItem('hb_profile', JSON.stringify(this.profileForm.value));
      this.profileForm.markAsPristine();
      this.showNotification('Perfil guardado correctamente');
    }
  }

  /**
   * Resetea el formulario de perfil
   */
  resetProfileForm(): void {
    this.loadUserData();
    this.profileForm.markAsPristine();
  }

  /**
   * Guarda las preferencias
   */
  savePreferences(): void {
    localStorage.setItem('hb_preferences', JSON.stringify(this.preferencesForm.value));
    this.preferencesForm.markAsPristine();
    this.showNotification('Preferencias guardadas correctamente');
  }

  /**
   * Resetea el formulario de preferencias
   */
  resetPreferencesForm(): void {
    this.preferencesForm.reset({
      moneda: 'COP',
      idioma: 'es',
      tema: 'dark',
      formatoFecha: 'DD/MM/YYYY',
    });
    this.preferencesForm.markAsPristine();
  }

  /**
   * Guarda las notificaciones
   */
  saveNotifications(): void {
    localStorage.setItem('hb_notifications', JSON.stringify(this.notificationsForm.value));
    this.notificationsForm.markAsPristine();
    this.showNotification('Notificaciones actualizadas');
  }

  /**
   * Abre el modal de cambio de contraseña
   */
  openChangePasswordModal(): void {
    // TODO: Implementar modal de cambio de contraseña
    this.showNotification('Función próximamente disponible');
  }

  /**
   * Configura la autenticación de dos factores
   */
  setup2FA(): void {
    // TODO: Implementar 2FA
    this.showNotification('Función próximamente disponible');
  }

  /**
   * Elimina la cuenta del usuario
   */
  deleteAccount(): void {
    if (
      confirm('¿Estás seguro de que deseas eliminar tu cuenta? Esta acción no se puede deshacer.')
    ) {
      // TODO: Implementar eliminación de cuenta
      this.showNotification('Función próximamente disponible');
    }
  }

  /**
   * Exporta los datos del usuario
   */
  exportData(): void {
    const data = {
      profile: this.profileForm.value,
      preferences: this.preferencesForm.value,
      notifications: this.notificationsForm.value,
      exportDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `honeybalance-datos-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    this.showNotification('Datos exportados correctamente');
  }

  /**
   * Muestra el historial de actividad
   */
  viewActivityLog(): void {
    // TODO: Implementar historial de actividad
    this.showNotification('Función próximamente disponible');
  }

  /**
   * Muestra una notificación toast
   */
  private showNotification(message: string): void {
    this.toastMessage.set(message);
    this.showToast.set(true);

    setTimeout(() => {
      this.showToast.set(false);
    }, 3000);
  }

  // ========================
  // Métodos del Sidebar Principal
  // ========================

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }

  onLogout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
