import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp, scaleIn } from '../../../../shared/animations';
import { AnimatedBackgroundComponent } from './animated-background.component';
import { HeroContentComponent } from './hero-content/hero-content.component';
import { ModalService } from '../../../../core/services/modal.service';
import { RegisterModalComponent } from '../../../../layout/modals/register-modal/register-modal.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AnimatedBackgroundComponent, HeroContentComponent],
  animations: [fadeInUp, scaleIn],
  styleUrls: ['./hero.component.scss'],
  template: `
    <section id="hero" class="relative min-h-[100vh] flex items-center justify-center py-16 md:py-20 bg-gradient-to-b from-[#0F0F0F] via-[#151515] to-[#1C1C1C] overflow-hidden">
      <div class="absolute inset-0 overflow-hidden">
        @defer (on timer(800ms)) {
          <app-animated-background></app-animated-background>
        }
        <div class="absolute inset-0 pointer-events-none">
          <div class="hero-glow"></div>
        </div>
      </div>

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
