import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ModalService } from '../../core/services/modal.service';
import { AuthService } from '../../core/services/auth.service';
import { LoginModalComponent } from '../modals/login-modal/login-modal.component';
import { RegisterModalComponent } from '../modals/register-modal/register-modal.component';
import { ContactModalComponent } from '../modals/contact-modal/contact-modal.component';
import { ChangePasswordModalComponent } from '../modals/change-password-modal/change-password-modal.component';
import { ScrollService } from '../../core/services/scroll.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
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
  // Derivamos el estado de scroll desde RxJS usando señales
  isScrolled = signal(false);
  isMobileMenuOpen = signal(false);
<<<<<<< HEAD
  isAuthenticated = signal(false);
  userName = signal<string>('');

  private authSubscription?: Subscription;

  constructor(
    private modalService: ModalService,
    private scrollService: ScrollService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Conecta ScrollService.scrolled$ a una signal reactiva
    const scrolledSig = toSignal(this.scrollService.scrolled$, { initialValue: false });
    // Mantiene actualizado isScrolled sin listeners manuales
    this.isScrolled = scrolledSig as unknown as typeof this.isScrolled;

    // Suscribirse al estado de autenticación
    this.authSubscription = this.authService.state$.subscribe((state: any) => {
      this.isAuthenticated.set(state.isAuthenticated);
      if (state.user) {
        this.userName.set(state.user.nombreCompleto || state.user.email);
      } else {
        this.userName.set('');
      }
    });
=======
  constructor(private modalService: ModalService, private scrollService: ScrollService) {
    const scrolledSig = toSignal(this.scrollService.scrolled$, { initialValue: false });
    this.isScrolled = scrolledSig as unknown as typeof this.isScrolled;
  }

  ngOnInit(): void {
    // Inicialización adicional si aplica
>>>>>>> feature/jorman
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
  }

  scrollToSection(id: string): void {
    // Usar scroll robusto con offset de header y reintentos
    (this.scrollService as any).scrollToElementId
      ? (this.scrollService as any).scrollToElementId(id, { behavior: 'smooth', retries: 3 })
      : this.scrollService.scrollToElement(id, { behavior: 'smooth', block: 'start' });
    this.isMobileMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.set(!this.isMobileMenuOpen());
  }

  // Nuevo: scroll suave al top
  scrollToTop(): void {
    this.scrollService.scrollToTop('smooth');
    this.isMobileMenuOpen.set(false);
  }

  // Nuevo: scroll a sección de contacto o al final de la página
  scrollToContactSection(): void {
    // Ancla directa al id del footer con reintentos; fallback al fondo
    const s = this.scrollService as any;
    if (s.scrollToElementId) {
      s.scrollToElementId('contact', { behavior: 'smooth', retries: 3 });
    } else {
      const contactEl =
        document.getElementById('contact') || document.getElementById('contact-section');
      if (contactEl) {
        contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        this.scrollService.scrollToY(document.body.scrollHeight, 'smooth');
      }
    }
    this.isMobileMenuOpen.set(false);
  }

  onLoginClick(): void {
    this.modalService.openLogin(LoginModalComponent);
  }

  onRegisterClick(): void {
    this.modalService.openRegister(RegisterModalComponent);
  }

  onContactClick(): void {
    this.modalService.openContact(ContactModalComponent);
  }

  onLogout(): void {
    this.authService.logout();
    this.isMobileMenuOpen.set(false);
    // El AuthService ya maneja la navegación y limpieza del estado
  }

  onChangePassword(): void {
    this.modalService.openLogin(ChangePasswordModalComponent);
    this.isMobileMenuOpen.set(false);
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
    this.isMobileMenuOpen.set(false);
  }
}
