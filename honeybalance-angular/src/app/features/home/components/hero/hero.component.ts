import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp, scaleIn } from '../../../../shared/animations';
import { HeroContentComponent } from './hero-content/hero-content.component';
import { ModalService } from '../../../../core/services/modal.service';
import { RegisterModalComponent } from '../../../../layout/modals/register-modal/register-modal.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, HeroContentComponent],
  animations: [fadeInUp, scaleIn],
  styleUrls: ['./hero.component.scss'],
  template: `
    <section id="hero" class="relative min-h-[100vh] flex items-center justify-center py-16 md:py-20 overflow-hidden">
      <app-hero-content (registerClick)="onRegisterClick()"></app-hero-content>
    </section>
  `,
})
export class HeroComponent {
  private modal = inject(ModalService);

  onRegisterClick() {
    this.modal.openRegister(RegisterModalComponent);
  }

}
