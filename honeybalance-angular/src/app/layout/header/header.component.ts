import { Component, OnInit, OnDestroy, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ModalService } from '../../core/services/modal.service';
import { AuthService } from '../../core/services/auth.service';
import { ScrollService } from '../../core/services/scroll.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, LogoComponent],
  templateUrl: './header.component.html',
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ transform: 'translateY(-100%)' }),
        animate('600ms ease-out', style({ transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('mobileMenu', [
      transition(':enter', [
        style({ opacity: 0, height: 0 }),
        animate('300ms ease-out', style({ opacity: 1, height: '*' })),
      ]),
      transition(':leave', [animate('300ms ease-in', style({ opacity: 0, height: 0 }))]),
    ]),
  ],
})
export class HeaderComponent implements OnInit, OnDestroy {
  // Servicios inyectados
  private modalService = inject(ModalService);
  private scrollService = inject(ScrollService);
  private authService = inject(AuthService);
  private router = inject(Router);

  // Señales reactivas de estado
  isScrolled = toSignal(this.scrollService.scrolled$, { initialValue: false });
  isMobileMenuOpen = signal(false);
  isAuthenticated = signal(false);
  userName = signal<string>('');
  mobileOnlyNotice = signal(false);

  private authSubscription?: Subscription;
  private mobileNoticeTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    // Suscribirse al estado de autenticación (tipado explícito)
    this.authSubscription = this.authService.state$.subscribe(
      (state: { isAuthenticated: boolean; token: string | null; user: any }) => {
        this.isAuthenticated.set(state.isAuthenticated);
        if (state.user) {
          this.userName.set(state.user.nombreCompleto || state.user.email);
        } else {
          this.userName.set('');
        }
      },
    );
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    if (this.mobileNoticeTimer) clearTimeout(this.mobileNoticeTimer);
  }

  private showMobileNotice(): void {
    this.isMobileMenuOpen.set(false);
    this.mobileOnlyNotice.set(true);
    if (this.mobileNoticeTimer) clearTimeout(this.mobileNoticeTimer);
    this.mobileNoticeTimer = setTimeout(() => this.mobileOnlyNotice.set(false), 3500);
  }

  scrollToSection(id: string): void {
    this.scrollService.scrollToElementId(id, { behavior: 'smooth', retries: 3 });
    this.isMobileMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.set(!this.isMobileMenuOpen());
  }

  scrollToTop(): void {
    this.scrollService.scrollToTop('smooth');
    this.isMobileMenuOpen.set(false);
  }

  scrollToContactSection(): void {
    this.scrollService.scrollToElementId('contact', { behavior: 'smooth', retries: 3 });
    this.isMobileMenuOpen.set(false);
  }

  async onLoginClick(): Promise<void> {
    if (window.innerWidth < 1024) { this.showMobileNotice(); return; }
    const { LoginModalComponent } = await import('../modals/login-modal/login-modal.component');
    this.modalService.openLogin(LoginModalComponent);
  }

  async onRegisterClick(): Promise<void> {
    if (window.innerWidth < 1024) { this.showMobileNotice(); return; }
    const { RegisterModalComponent } = await import('../modals/register-modal/register-modal.component');
    this.modalService.openRegister(RegisterModalComponent);
  }

  async onContactClick(): Promise<void> {
    const { ContactModalComponent } = await import('../modals/contact-modal/contact-modal.component');
    this.modalService.openContact(ContactModalComponent);
  }

  onLogout(): void {
    this.authService.logout();
    this.isMobileMenuOpen.set(false);
    // El AuthService ya maneja la navegación y limpieza del estado
  }

  async onChangePassword(): Promise<void> {
    this.isMobileMenuOpen.set(false);
    const { CambiarPasswordDialogComponent } = await import('../../features/settings/dialogs/cambiar-password-dialog.component');
    this.modalService.openChangePassword(CambiarPasswordDialogComponent);
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
    this.isMobileMenuOpen.set(false);
  }
}
