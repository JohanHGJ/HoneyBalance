import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ScrollService } from '../../../../core/services/scroll.service';
import { ModalService } from '../../../../core/services/modal.service';
import { ContactModalComponent } from '../../../../layout/modals/contact-modal/contact-modal.component';
import { LogoComponent } from '../../../../shared/components/logo/logo.component';

@Component({
  selector: 'app-landing-footer',
  standalone: true,
  imports: [LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; background: #080808; }

    .footer-glow {
      position: absolute;
      top: 0; left: 50%; transform: translateX(-50%);
      width: 480px; height: 1px;
      background: linear-gradient(90deg, transparent, rgba(246,198,103,0.35), transparent);
    }

    .footer-link {
      color: #6b7280;
      font-size: 0.875rem;
      transition: color 150ms;
      background: none; border: none; cursor: pointer; padding: 0; text-align: left;
    }
    .footer-link:hover { color: #f6c667; }

    .footer-col-title {
      color: #9ca3af;
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 1rem;
    }
  `],
  template: `
    <footer id="footer" class="relative z-10 pt-14 pb-8 px-6 overflow-x-hidden">
      <div class="footer-glow"></div>

      <div class="max-w-6xl mx-auto">
        <!-- Main grid -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">

          <!-- Brand -->
          <div class="md:col-span-2">
            <div class="flex items-center gap-2.5 mb-4">
              <app-logo className="w-7 h-7"></app-logo>
              <span class="text-[#f6c667] font-demo text-lg font-bold tracking-tight">HoneyBalance</span>
            </div>
            <p class="text-gray-500 text-sm leading-relaxed max-w-[260px]">
              La plataforma de finanzas más simple e intuitiva para uso personal y pequeños emprendimientos.
            </p>
          </div>

          <!-- Producto -->
          <div>
            <p class="footer-col-title">Producto</p>
            <ul class="space-y-2.5">
              <li><button class="footer-link" (click)="scrollToTop()">Inicio</button></li>
              <li><button class="footer-link" (click)="scrollToFuncionalidades()">Funcionalidades</button></li>
            </ul>
          </div>

          <!-- Soporte -->
          <div>
            <p class="footer-col-title">Soporte</p>
            <ul class="space-y-2.5">
              <li><button class="footer-link" (click)="openContact()">Contacto</button></li>
              <li><a href="/privacidad" class="footer-link">Privacidad</a></li>
              <li><a href="/terminos" class="footer-link">Términos</a></li>
            </ul>
          </div>
        </div>

        <!-- Bottom bar -->
        <div class="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p class="text-gray-700 text-xs">© {{ year }} HoneyBalance. Todos los derechos reservados.</p>
          <p class="text-gray-800 text-xs">soporte&#64;honeybalance.online</p>
        </div>
      </div>
    </footer>
  `,
})
export class LandingFooterComponent {
  private scrollService = inject(ScrollService);
  private modalService = inject(ModalService);

  readonly year = new Date().getFullYear();

  scrollToTop(): void { this.scrollService.scrollToTop('smooth'); }

  scrollToFuncionalidades(): void {
    this.scrollService.scrollToElementId('entornos', { behavior: 'smooth', retries: 3 });
  }

  openContact(): void { this.modalService.openContact(ContactModalComponent); }
}
