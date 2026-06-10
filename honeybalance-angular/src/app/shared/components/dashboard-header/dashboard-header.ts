import {
  Component,
  HostListener,
  ChangeDetectionStrategy,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { ConfiguracionesUsuarioService } from '../../../core/services/configuraciones-usuario.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ModalService } from '../../../core/services/modal.service';
import { AuthService } from '../../../core/services/auth.service';
import { ContactModalComponent } from '../../../layout/modals/contact-modal/contact-modal.component';
import { ReportModalComponent } from '../../../layout/modals/report-modal/report-modal.component';
import { LogoComponent } from '../logo/logo.component';
import { EditProfileModalComponent } from '../../modals/edit-profile-modal/edit-profile-modal.component';
import { HbIconComponent } from '../icon/hb-icon.component';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-dashboard-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HbIconComponent, LogoComponent],
  templateUrl: './dashboard-header.html',
  styleUrl: './dashboard-header.scss',
})
export class DashboardHeaderComponent {
  private router = inject(Router);
  private modalService = inject(ModalService);
  readonly authService = inject(AuthService);
  private dialog = inject(MatDialog);
  private overlay = inject(Overlay);
  private hostRef = inject(ElementRef<HTMLElement>);
  private configService = inject(ConfiguracionesUsuarioService);
  readonly themeService = inject(ThemeService);

  // Inputs
  userName = input<string>('');
  userRole = input<string>('Administrador');
  userAvatar = input<string | null>(null);
  userInitials = input<string>('UH');
  /** Etiqueta del módulo activo mostrada bajo el logo: 'Personal' | 'Empresarial' */
  moduleLabel = input<string>('Personal');
  /** Oculta los botones de Reportes y Contáctanos (en modo admin) */
  hideActionButtons = input<boolean>(false);

  // Outputs (mantenidos para compatibilidad)
  onThemeClick = output<void>();
  onLanguageClick = output<void>();
  onNotificationsClick = output<void>();

  userMenuOpen = signal(false);
  private configLocal = toSignal(this.configService.configLocal$, {
    initialValue: this.configService.obtenerConfiguracionCombinada(),
  });

  displayName = computed(() => {
    const fromConfig = this.configLocal()?.nombreCompleto?.trim();
    if (fromConfig) return fromConfig;
    const fromInput = this.userName()?.trim();
    if (fromInput) return fromInput;
    const fromToken = this.authService.getCurrentUser();
    if (fromToken?.nombreCompleto?.trim()) return fromToken.nombreCompleto.trim();
    if (fromToken?.email?.trim()) return fromToken.email.trim();
    return 'HoneyBalance';
  });
  displayAvatar = computed(() => this.configLocal()?.avatarBase64 || this.userAvatar() || null);
  displayInitials = computed(() => {
    const name = this.displayName().trim();
    if (!name) return this.userInitials();

    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    if (parts.length === 1 && parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return this.userInitials();
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.hostRef.nativeElement.contains(event.target as Node)) {
      this.userMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapePress(): void {
    this.userMenuOpen.set(false);
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.userMenuOpen.update((open) => !open);
  }

  handleThemeToggle(): void {
    this.themeService.toggle();
    this.onThemeClick.emit();
  }

  openReportModal(): void {
    this.modalService.openReport(ReportModalComponent);
  }

  openContactModal(): void {
    this.modalService.openContact(ContactModalComponent);
  }

  openEditProfile(): void {
    this.userMenuOpen.set(false);
    this.dialog.open(EditProfileModalComponent, {
      width: '100%',
      maxWidth: '640px',
      panelClass: 'custom-dialog-container',
      scrollStrategy: this.overlay.scrollStrategies.block(),
      autoFocus: false,
      restoreFocus: false,
    });
  }

  goToSettings(): void {
    this.userMenuOpen.set(false);
    this.router.navigate(['/dashboard/settings']);
  }

  logout(): void {
    this.userMenuOpen.set(false);
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
