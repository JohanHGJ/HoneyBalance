import { Component, inject, ChangeDetectionStrategy, signal, OnDestroy } from '@angular/core';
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

    @if (mobileNotice()) {
      <div
        class="hb-hero-notice fixed bottom-4 left-3 right-3 z-[300] px-4 py-3.5 bg-[#1a1a1a] border border-[#f6c667]/30 rounded-xl shadow-2xl"
        role="alert"
        aria-live="assertive"
      >
        <p class="text-white text-sm font-semibold mb-1">Solo disponible en desktop</p>
        <p class="text-gray-400 text-xs leading-relaxed">La aplicación solo está disponible para escritorio. Accede desde tu computador para registrarte.</p>
      </div>
    }
  `,
  styles: [`
    @keyframes hb-hero-notice-in {
      from { opacity: 0; transform: translateY(16px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0)    scale(1);    }
    }
    .hb-hero-notice { animation: hb-hero-notice-in 300ms ease-out both; }
  `],
})
export class HeroComponent implements OnDestroy {
  private modal = inject(ModalService);

  mobileNotice = signal(false);
  private noticeTimer?: ReturnType<typeof setTimeout>;

  onRegisterClick() {
    if (window.innerWidth < 1024) {
      this.mobileNotice.set(true);
      if (this.noticeTimer) clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => this.mobileNotice.set(false), 3500);
      return;
    }
    this.modal.openRegister(RegisterModalComponent);
  }

  ngOnDestroy(): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
  }
}
