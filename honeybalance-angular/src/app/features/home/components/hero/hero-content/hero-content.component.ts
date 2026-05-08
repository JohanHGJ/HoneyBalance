import { Component, EventEmitter, Output, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollService } from '../../../../../core/services/scroll.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';
import { auditTime, distinctUntilChanged, map } from 'rxjs/operators';

@Component({
  selector: 'app-hero-content',
  standalone: true,
  imports: [CommonModule, InViewportDirective],
  templateUrl: './hero-content.component.html',
  styleUrls: ['./hero-content.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroContentComponent {
  private scroll = inject(ScrollService);

  @Output() registerClick = new EventEmitter<void>();
  @Output() demoClick = new EventEmitter<void>();

  contentOpacity = 1;

  constructor() {
    const fadeDistance = 500;
    this.scroll.scrollY$
      .pipe(
        auditTime(80),
        map((y) => Math.max(0, Math.min(1, 1 - y / fadeDistance))),
        map((opacity) => Math.round(opacity * 100) / 100),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((opacity) => {
        this.contentOpacity = opacity;
      });
  }

  scrollToHowItWorks() {
    this.scroll.scrollToElement('how-it-works');
  }
}
