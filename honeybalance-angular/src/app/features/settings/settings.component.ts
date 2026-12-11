/**
 * @fileoverview Componente de Configuración
 * @description Panel de configuración completo con menú lateral
 *
 * INTEGRACIÓN CON BACKEND:
 * - Perfil: GET/PUT /api/ConfiguracionesUsuario/usuario/{id}
 * - Preferencias: PUT /api/ConfiguracionesUsuario/{id}
 * - Notificaciones: Solo localStorage (backend no soporta)
 * - Seguridad: POST /api/auth/cambiar-password, GET /api/Sesiones, DELETE /api/auth/cuenta
 * - Privacidad: localStorage
 *
 * @see ConfiguracionesUsuarioService para detalles de integración
 */

import { Component, OnInit, OnDestroy, inject, signal, computed, ViewChild, ElementRef, ChangeDetectionStrategy, ChangeDetectorRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { Subject, catchError, firstValueFrom, of, takeUntil } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfiguracionLocal } from '../../core/models/configuracion-usuario.model';
import { TransaccionResponseDto } from '../../core/models/api-models';
import { SesionUsuario } from '../../core/models/auth.models';
import { CambiarPasswordDialogComponent } from './dialogs/cambiar-password-dialog.component';
import {
  EliminarCuentaDialogComponent,
  EliminarCuentaDialogData,
} from './dialogs/eliminar-cuenta-dialog.component';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { fadeInUp } from '../../shared/animations';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { ProfileEditorComponent } from '../../shared/components/profile-editor/profile-editor.component';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { ExportPdfService } from '../entornos-personales/services/export-pdf.service';
import { serializeSettingsData } from '../entornos-personales/services/pdf-serializers';
import { EntornoStorageService } from '../entornos-personales/services/entorno-storage.service';
import { ACTIVE_MODULO_CLAVES, MODULOS } from '../entornos-personales/constants/modulos.constants';
import { MetasService } from '../metas/services/metas.service';
import { Meta } from '../metas/models/meta.model';
import { TransaccionesService } from '../transacciones/services/transacciones.service';
import { TourService } from '../onboarding/tour.service';
import { HabeasDataService } from '../entornos-personales/services/habeas-data.service';
import { EmpresaConfigService } from '../empresa/services/empresa-config.service';

const FORMATO_FECHA_SESION = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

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
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    ProfileEditorComponent,
    MatSelectModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  animations: [fadeInUp],
})
export class SettingsComponent implements OnInit, OnDestroy {
  @ViewChild('avatarInput') avatarInput!: ElementRef<HTMLInputElement>;

  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  themeService = inject(ThemeService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private exportPdf = inject(ExportPdfService);
  private entornoStorage = inject(EntornoStorageService);
  private metasService = inject(MetasService);
  private transaccionesService = inject(TransaccionesService);
  private tourService = inject(TourService);
  private habeasDataService = inject(HabeasDataService);
  private empresaConfig = inject(EmpresaConfigService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();
  private layoutState = inject(LayoutStateService);
  private dialog = inject(MatDialog);

  constructor() {
    // Keep preferencesForm.tema in sync with ThemeService whenever the theme changes
    // (e.g., when user toggles theme from the header while on this page)
    effect(() => {
      const theme = this.themeService.theme();
      if (this.preferencesForm.controls.tema.value !== theme) {
        this.preferencesForm.controls.tema.setValue(theme, { emitEvent: false });
        this.cdr.markForCheck();
      }
    });
  }

  user = signal<any>(null);
  // Estado del sidebar compartido con el servicio
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  // Sección activa del menú de configuración
  activeSection = signal<string>('profile');

  // Estado del avatar
  avatarHovered = signal<boolean>(false);
  userAvatar = signal<string | null>(null);
  userEmail = signal<string>('');

  // Toast de notificaciones (interno del componente)
  showToast = signal<boolean>(false);
  toastMessage = signal<string>('');

  // Estados de carga y conexión (desde el servicio)
  loading = this.configService.loading;
  backendDisponible = this.configService.backendDisponible;

  // ID de configuración del backend (si existe)
  private configId: number | null = null;

  // Las cuentas creadas con Google no tienen contraseña; se asume que sí mientras la API no responda.
  readonly tienePassword = signal(true);
  readonly sesiones = signal<SesionUsuario[]>([]);
  readonly sesionesEstado = signal<'sin-cargar' | 'cargando' | 'listo' | 'error'>('sin-cargar');

  private readonly BASE_SIDEBAR_ITEMS: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'transactions', label: 'Mis Gastos', icon: 'receipt', route: '/dashboard/transacciones' },
    { id: 'goals', label: 'Ahorro', icon: 'target', route: '/dashboard/ahorro' },
    { id: 'entornos', label: 'Entornos', icon: 'compass', route: '/dashboard/entornos' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  private readonly ADMIN_SIDEBAR_ITEM: SidebarItem = {
    id: 'admin', label: 'Admin', icon: 'shield', route: '/admin',
  };

  sidebarItems = computed<SidebarItem[]>(() => {
    const u = this.user() as any;
    return u?.rol === 'SuperAdmin' || u?.rol === 'Administrador'
      ? [...this.BASE_SIDEBAR_ITEMS, this.ADMIN_SIDEBAR_ITEM]
      : this.BASE_SIDEBAR_ITEMS;
  });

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

  // Opciones de tema (solo dark y light)
  themes: Theme[] = [
    { id: 'dark', label: 'Oscuro' },
    { id: 'light', label: 'Claro' },
  ];

  // Formulario de Perfil
  profileForm = this.fb.group({
    nombreCompleto: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
  });

  // Formulario de Preferencias
  preferencesForm = this.fb.group({
    moneda: ['COP'],
    idioma: ['es'],
    tema: ['dark'],
  });

  // Formulario de Notificaciones
  notificationsForm = this.fb.group({
    alertasGastos: [true],
    resumenSemanal: [false],
    progresoMetas: [true],
    metasProximas: [true],
  });

  // ========================
  // Habeas Data
  // ========================
  private habeasDataRefresh = signal(0);

  readonly habeasDataEstado = computed<'aceptado' | 'rechazado' | 'pendiente'>(() => {
    this.habeasDataRefresh();
    if (this.habeasDataService.tieneConsentimiento()) return 'aceptado';
    if (this.habeasDataService.haRechazado()) return 'rechazado';
    return 'pendiente';
  });

  aceptarHabeasData(): void {
    this.habeasDataService.aceptar();
    this.habeasDataRefresh.update(v => v + 1);
    this.toast.success(
      'Ya puedes guardar registros en todos los entornos personales.',
      'Tratamiento de datos aceptado',
    );
  }

  ngOnInit(): void {
    this.loadUserData();
    this.cargarTipoDeAcceso();
    // Primero cargar configuración local (siempre actualizada)
    this.cargarConfiguracionLocal();
    // Luego intentar sincronizar con backend (no sobrescribe si local es más reciente)
    this.sincronizarConBackendSiNecesario();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Carga los datos del usuario actual desde AuthService
   */
  private loadUserData(): void {
    const user = this.auth.getCurrentUser();
    if (user) {
      this.user.set(user);
      this.profileForm.patchValue({
        nombreCompleto: user.nombreCompleto || '',
        email: user.correo || user.email || '',
      });
      this.userEmail.set(user.correo || user.email || '');
    }
  }

  /**
   * Sincroniza con el backend solo para obtener el configId si no lo tenemos
   * NO sobrescribe los valores del formulario (la configuración local es la fuente de verdad)
   */
  private sincronizarConBackendSiNecesario(): void {
    this.configService
      .obtenerConfiguracion()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (configBackend) => {
          if (configBackend) {
            // Solo guardar el ID para futuras actualizaciones
            this.configId = configBackend.configuracionId || null;
            console.log('[SettingsComponent] ✅ ConfigId obtenido del backend:', this.configId);
          }
        },
        error: () => {
          console.log('[SettingsComponent] ⚠️ Backend no disponible, usando solo local');
        },
      });

    // Cargar avatar (siempre local - backend no soporta archivos)
    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }

    // Cargar notificaciones (siempre local - backend no soporta)
    const notificaciones = this.configService.obtenerNotificaciones();
    this.notificationsForm.patchValue(notificaciones);
  }

  /**
   * @deprecated Use cargarConfiguracionLocal() + sincronizarConBackendSiNecesario() instead
   * Carga la configuración completa (backend + local)
   * ESTRATEGIA: Backend primero, fallback a localStorage
   */
  private cargarConfiguracionCompleta(): void {
    // 1. Intentar cargar del backend
    this.configService
      .obtenerConfiguracion()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (configBackend) => {
          if (configBackend) {
            // Configuración encontrada en backend
            this.configId = configBackend.configuracionId || null;
            this.aplicarConfiguracionBackend(configBackend);
          } else {
            // No hay config en backend - usar local
            this.cargarConfiguracionLocal();
          }
        },
        error: () => {
          // Error de red - usar local
          this.cargarConfiguracionLocal();
        },
      });

    // 2. Cargar avatar (siempre local - backend no soporta archivos)
    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }

    // 3. Cargar notificaciones (siempre local - backend no soporta)
    const notificaciones = this.configService.obtenerNotificaciones();
    this.notificationsForm.patchValue(notificaciones);
  }

  /**
   * Aplica la configuración obtenida del backend a los formularios
   */
  private aplicarConfiguracionBackend(config: any): void {
    // Preferencias
    this.preferencesForm.patchValue({
      moneda: config.monedaPreferida || 'COP',
      idioma: config.idioma || 'es',
      tema: config.tema || 'dark',
    });

    console.log('[SettingsComponent] ✅ Configuración aplicada desde backend');
  }

  /**
   * Carga la configuración guardada desde localStorage (fallback)
   */
  private cargarConfiguracionLocal(): void {
    const configLocal = this.configService.obtenerConfiguracionCombinada();

    // Aplicar preferencias — tema siempre desde ThemeService (fuente única de verdad)
    this.preferencesForm.patchValue({
      moneda: configLocal.moneda,
      idioma: configLocal.idioma,
      tema: this.themeService.theme(),
    });

    // Aplicar perfil
    if (configLocal.nombreCompleto) {
      this.profileForm.patchValue({
        nombreCompleto: configLocal.nombreCompleto,
      });
    }

    console.log('[SettingsComponent] 📂 Configuración cargada desde localStorage');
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
    if (sectionId === 'security' && this.sesionesEstado() === 'sin-cargar') {
      this.cargarSesiones();
    }
  }

  private cargarTipoDeAcceso(): void {
    this.auth
      .getMe()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (usuario) => this.tienePassword.set(usuario?.tienePassword !== false),
        error: () => this.tienePassword.set(true),
      });
  }

  cargarSesiones(): void {
    this.sesionesEstado.set('cargando');
    this.auth
      .obtenerSesiones()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (sesiones) => {
          this.sesiones.set(sesiones);
          this.sesionesEstado.set('listo');
        },
        error: () => this.sesionesEstado.set('error'),
      });
  }

  /** La API guarda las fechas en UTC sin zona; se marcan como UTC para mostrarlas en la hora local. */
  fechaSesion(fecha: string | null): string {
    if (!fecha) return 'Fecha no registrada';
    const utc = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(fecha) ? fecha : `${fecha}Z`);
    return FORMATO_FECHA_SESION.format(utc);
  }

  dispositivoSesion(userAgent: string | null): string {
    if (!userAgent) return 'Dispositivo no registrado';
    const navegador = /Edg\//.test(userAgent)
      ? 'Edge'
      : /OPR\/|Opera/.test(userAgent)
        ? 'Opera'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Firefox\//.test(userAgent)
            ? 'Firefox'
            : /Safari\//.test(userAgent)
              ? 'Safari'
              : 'Navegador';
    const sistema = /Windows/.test(userAgent)
      ? 'Windows'
      : /Android/.test(userAgent)
        ? 'Android'
        : /iPhone|iPad|iOS/.test(userAgent)
          ? 'iOS'
          : /Mac OS X|Macintosh/.test(userAgent)
            ? 'macOS'
            : /Linux/.test(userAgent)
              ? 'Linux'
              : '';
    return sistema ? `${navegador} en ${sistema}` : navegador;
  }

  /**
   * Dispara el input de archivo para subir avatar
   */
  triggerAvatarUpload(): void {
    this.avatarInput.nativeElement.click();
  }

  /**
   * Maneja el cambio de avatar
   * NOTA: Solo localStorage - backend no soporta upload de archivos
   */
  onAvatarChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validar tamaño (máximo 500KB para localStorage)
      if (file.size > 500 * 1024) {
        this.toast.error('La imagen es muy grande. Máximo 500KB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.userAvatar.set(result);
        this.configService.guardarAvatar(result);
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
    this.configService.eliminarAvatar();
    this.showNotification('Foto de perfil eliminada');
  }

  /**
   * Guarda los cambios del perfil
   * ESTRATEGIA: Backend primero, fallback a localStorage
   */
  saveProfile(): void {
    if (this.profileForm.valid) {
      const profileData = this.profileForm.value;

      // Guardar en backend (si hay conexión)
      this.configService
        .guardarConfiguracion({
          nombreCompleto: profileData.nombreCompleto || undefined,
        })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.profileForm.markAsPristine();
            this.showNotification('Perfil guardado correctamente');
          },
          error: () => {
            // El servicio ya guarda en localStorage como fallback
            this.profileForm.markAsPristine();
          },
        });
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
   * ESTRATEGIA: Backend primero, fallback a localStorage
   */
  savePreferences(): void {
    const prefsData = this.preferencesForm.value;

    this.configService
      .guardarConfiguracion({
        moneda: prefsData.moneda || 'COP',
        idioma: prefsData.idioma || 'es',
        tema: prefsData.tema || 'dark',
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.preferencesForm.markAsPristine();
          this.showNotification('Preferencias guardadas correctamente');
        },
        error: () => {
          // El servicio ya guarda en localStorage como fallback
          this.preferencesForm.markAsPristine();
        },
      });
  }

  /**
   * Resetea el formulario de preferencias
   */
  resetPreferencesForm(): void {
    this.preferencesForm.reset({
      moneda: 'COP',
      idioma: 'es',
      tema: 'dark',
    });
    this.preferencesForm.markAsPristine();
  }

  /**
   * Guarda las notificaciones
   * NOTA: Solo localStorage - backend no tiene soporte para notificaciones
   */
  saveNotifications(): void {
    const notifData = this.notificationsForm.value as ConfiguracionLocal['notificaciones'];
    this.configService.guardarNotificaciones(notifData);
    this.notificationsForm.markAsPristine();
    this.showNotification('Notificaciones actualizadas');
  }

  openChangePasswordModal(): void {
    if (!this.tienePassword()) return;
    this.dialog.open(CambiarPasswordDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: 'first-tabbable',
    });
  }

  deleteAccount(): void {
    this.dialog
      .open<EliminarCuentaDialogComponent, EliminarCuentaDialogData, boolean>(
        EliminarCuentaDialogComponent,
        {
          width: '460px',
          maxWidth: '95vw',
          panelClass: 'custom-dialog-container',
          autoFocus: 'first-tabbable',
          data: { tienePassword: this.tienePassword() },
        },
      )
      .afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe((eliminada) => {
        if (eliminada) this.limpiarYCerrarSesion();
      });
  }

  private limpiarYCerrarSesion(): void {
    this.configService.limpiarDatosLocales();
    this.empresaConfig.resetear();
    this.entornoStorage.resetAll();
    localStorage.removeItem('hb-transacciones-sync-ts');
    this.toast.success('Tu cuenta y tus datos fueron eliminados');
    this.auth.logout();
    this.router.navigate(['/']);
  }

  /**
   * Exporta los datos del usuario
   */
  async exportData(): Promise<void> {
    const nowIso = new Date().toISOString();
    const transacciones = await this.obtenerTransaccionesParaExportacion();
    const metas = this.obtenerMetasParaExportacion();
    const entornos = this.obtenerEntornosParaExportacion();

    const notificaciones = this.notificationsForm.value;
    const totalNotificaciones = Object.keys(notificaciones).length;
    const notificacionesActivas = Object.values(notificaciones).filter(Boolean).length;
    const config = this.configService.obtenerConfiguracionCombinada();

    const totalIngresos = transacciones
      .filter((item) => item.tipo === 'ingreso')
      .reduce((sum, item) => sum + item.monto, 0);
    const totalGastos = transacciones
      .filter((item) => item.tipo === 'gasto')
      .reduce((sum, item) => sum + item.monto, 0);

    const metasTotales = metas.length;
    const metasActivas = metas.filter((meta) => !meta.completada && meta.activa !== false).length;
    const metasCompletadas = metas.filter((meta) => meta.completada).length;
    const ahorroEnMetas = metas.reduce((sum, meta) => sum + meta.montoActual, 0);
    const objetivoMetas = metas.reduce((sum, meta) => sum + meta.montoObjetivo, 0);

    const totalRegistrosEntornos = entornos.reduce((sum, entorno) => sum + entorno.registros, 0);
    const modulosConRegistros = entornos.filter((entorno) => entorno.registros > 0).length;

    const nombreUsuario =
      this.profileForm.controls.nombreCompleto.value ||
      this.user()?.nombreCompleto ||
      this.user()?.name ||
      'Usuario HoneyBalance';
    const correo = this.profileForm.controls.email.value || this.userEmail();

    const sections = serializeSettingsData({
      nombreUsuario,
      correo,
      moneda: config.moneda,
      tema: config.tema,
      backendDisponible: this.backendDisponible(),
      sincronizado: config.sincronizadoConBackend,
      notificacionesActivas,
      totalNotificaciones,
      tieneAvatar: Boolean(this.userAvatar()),
      totalIngresos,
      totalGastos,
      totalTransacciones: transacciones.length,
      metasTotales,
      metasActivas,
      metasCompletadas,
      ahorroEnMetas,
      objetivoMetas,
      totalRegistrosEntornos,
      modulosConRegistros,
      transaccionesRecientes: transacciones
        .slice()
        .sort((a, b) => {
          const fechaA = new Date(a.fechaCreacion || a.fecha).getTime();
          const fechaB = new Date(b.fechaCreacion || b.fecha).getTime();
          return fechaB - fechaA;
        })
        .slice(0, 12)
        .map((item) => ({
          fecha: item.fechaCreacion || item.fecha,
          nombre: item.nombre,
          tipo: item.tipo,
          monto: item.monto,
          categoria: item.categoria,
        })),
      metasResumen: metas
        .slice()
        .sort((a, b) => b.montoActual - a.montoActual)
        .slice(0, 12)
        .map((meta) => ({
          nombre: meta.nombre,
          montoActual: meta.montoActual,
          montoObjetivo: meta.montoObjetivo,
          completada: Boolean(meta.completada),
        })),
      entornosResumen: entornos,
      fechaExportacion: nowIso,
    });

    try {
      await this.exportPdf.exportSnapshotToPdf('settings', sections);
      this.showNotification('Datos exportados en PDF correctamente');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      this.toast.error(`No fue posible exportar tus datos: ${message}`);
    }
  }

  private async obtenerTransaccionesParaExportacion(): Promise<TransaccionResponseDto[]> {
    return firstValueFrom(
      this.transaccionesService.obtenerMisTransacciones().pipe(
        catchError((error) => {
          console.warn(
            '[SettingsComponent] No se pudieron cargar transacciones para exportación.',
            error,
          );
          return of<TransaccionResponseDto[]>([]);
        }),
      ),
    );
  }

  private obtenerMetasParaExportacion(): Meta[] {
    return this.metasService.metas().slice();
  }

  private obtenerEntornosParaExportacion(): {
    nombre: string;
    registros: number;
    valorPrincipal: string;
  }[] {
    const nombreModulo = new Map(MODULOS.map((modulo) => [modulo.clave, modulo.nombre]));

    return ACTIVE_MODULO_CLAVES.map((clave) => {
      const registros = this.entornoStorage.obtenerRegistros(clave);
      const ultimoRegistro = registros[0];

      return {
        nombre: nombreModulo.get(clave) ?? clave,
        registros: registros.length,
        valorPrincipal: this.formatearValorEntorno(ultimoRegistro?.valorPrincipal),
      };
    });
  }

  private formatearValorEntorno(valor: string | undefined): string {
    if (!valor || !valor.trim()) {
      return '—';
    }

    const contenido = valor.trim();
    if (contenido === '[object Object]') {
      return 'Dato estructurado';
    }

    const numerico = contenido.replace(/[^\d,.-]/g, '');
    const tieneDigitos = /\d/.test(numerico);
    const tieneTexto = /[a-zA-Z]/.test(contenido);

    if (!tieneDigitos || (tieneTexto && !/\$|€|£|¥/.test(contenido))) {
      return contenido;
    }

    const numero = this.parsearNumeroFlexible(numerico);
    if (Number.isNaN(numero)) {
      return contenido;
    }

    return new Intl.NumberFormat('es-CO', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(numero);
  }

  private parsearNumeroFlexible(valor: string): number {
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(valor)) {
      return Number(valor.replace(/\./g, '').replace(',', '.'));
    }

    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(valor)) {
      return Number(valor.replace(/,/g, ''));
    }

    return Number(valor.replace(/,/g, '.'));
  }

  /**
   * Limpia solo las configuraciones locales (sin eliminar cuenta)
   */
  clearLocalData(): void {
    const confirmar = confirm(
      '¿Seguro que deseas limpiar los datos locales? Esta acción elimina preferencias guardadas en este navegador y no se puede deshacer.',
    );
    if (!confirmar) {
      return;
    }

    const limpio = this.configService.limpiarDatosLocales();
    if (!limpio) {
      const error = this.configService.ultimoError() ?? 'No fue posible limpiar los datos locales.';
      this.toast.error(error, 'Error de validación');
      return;
    }

    this.empresaConfig.resetear();
    localStorage.removeItem('hb-transacciones-sync-ts');
    this.entornoStorage.resetAll();
    this.cargarConfiguracionCompleta(); // Recargar desde backend si está disponible
    this.showNotification('Datos locales eliminados');
  }

  openReportModal(): void {
    this.toast.info('Reporta tus bugs en nuestro correo soporte@honeybalance.online.', 'Reportes y bugs');
  }

  openContactModal(): void {
    this.toast.info('Escríbenos a soporte@honeybalance.online para recibir ayuda.', 'Contáctanos');
  }

  restartTour(): void { this.tourService.restartTour(); }

  /**
   * Muestra una notificación toast (interno del componente)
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
    this.layoutState.toggle(collapsed);
  }

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.showNotification('Foto de perfil actualizada');
  }

  /** Aplica el tema inmediatamente al hacer clic en la opción */
  selectTheme(themeId: string): void {
    this.preferencesForm.controls.tema.setValue(themeId);
    this.preferencesForm.markAsDirty();
    this.themeService.setTheme(themeId as 'dark' | 'light');
  }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
  onUserClick(): void {}

  onLogout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
