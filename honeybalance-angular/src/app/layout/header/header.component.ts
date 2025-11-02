import { Component, OnInit, OnDestroy, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ModalService } from '../../core/services/modal.service';
import { LoginModalComponent } from '../modals/login-modal/login-modal.component';
import { RegisterModalComponent } from '../modals/register-modal/register-modal.component';
import { ContactModalComponent } from '../modals/contact-modal/contact-modal.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, LogoComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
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
  isScrolled = signal(false);
  isMobileMenuOpen = signal(false);
  constructor(private modalService: ModalService) {}

  @HostListener('window:scroll')
  onWindowScroll() {
    this.isScrolled.set(window.scrollY > 20);
  }

  ngOnInit(): void {}

  ngOnDestroy(): void {}

  scrollToSection(id: string): void {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.isMobileMenuOpen.set(false);
    }
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.set(!this.isMobileMenuOpen());
  }

  // Nuevo: scroll suave al top
  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.isMobileMenuOpen.set(false);
  }

  // Nuevo: scroll a sección de contacto o al final de la página
  scrollToContactSection(): void {
    const contactEl = document.getElementById('contact') || document.getElementById('contact-section');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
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
}
