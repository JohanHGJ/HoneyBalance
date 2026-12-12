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
  templateUrl: './landing-footer.component.html',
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
