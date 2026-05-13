import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeroContentComponent } from './hero-content/hero-content.component';
import { InteractiveDemoComponent } from './interactive-demo/interactive-demo.component';
import { ModalService } from '../../../../core/services/modal.service';
import { RegisterModalComponent } from '../../../../layout/modals/register-modal/register-modal.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, HeroContentComponent, InteractiveDemoComponent],
  styleUrls: ['./hero.component.scss'],
  template: `
    <section
      id="hero"
      class="relative min-h-[100vh] flex items-center justify-center py-16 md:py-20 section-bg overflow-hidden"
    >
      <div class="relative z-10 w-full">
        <app-hero-content
          (registerClick)="onRegisterClick()"
          (demoClick)="isDemoOpen = true"
        ></app-hero-content>
      </div>
    </section>

    <app-interactive-demo
      [isOpen]="isDemoOpen"
      (close)="isDemoOpen = false"
    />
  `,
})
export class HeroComponent {
  private modal = inject(ModalService);
  isDemoOpen = false;

  onRegisterClick() {
    this.modal.openRegister(RegisterModalComponent);
  }
}
