import { Component, inject, signal, ChangeDetectionStrategy, output } from '@angular/core';
import { ScrollService } from '../../../../../core/services/scroll.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TextEffectComponent } from '../../../../../shared/components/text-effect/text-effect.component';

@Component({
  selector: 'app-hero-content',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TextEffectComponent],
  templateUrl: './hero-content.component.html',
  styleUrls: ['./hero-content.component.scss'],
})
export class HeroContentComponent {
  private scroll = inject(ScrollService);

  registerClick = output<void>();

  readonly contentOpacity = signal(1);

  constructor() {
    this.scroll.scrollY$
      .pipe(takeUntilDestroyed())
      .subscribe((y) => {
        const fadeDistance = 500;
        this.contentOpacity.set(Math.max(0, Math.min(1, 1 - y / fadeDistance)));
      });
  }

  scrollToHowItWorks() {
    this.scroll.scrollToElement('transacciones');
  }
}
