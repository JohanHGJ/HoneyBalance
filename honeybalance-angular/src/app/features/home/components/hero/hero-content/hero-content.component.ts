import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollService } from '../../../../../core/services/scroll.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';

@Component({
  selector: 'app-hero-content',
  standalone: true,
  imports: [CommonModule, InViewportDirective],
  templateUrl: './hero-content.component.html',
  styleUrls: ['./hero-content.component.scss'],
})
export class HeroContentComponent {
  private scroll = inject(ScrollService);

  @Output() registerClick = new EventEmitter<void>();
  @Output() demoClick = new EventEmitter<void>();

  scrollY = 0;
  contentOpacity = 1;

  constructor() {
    this.scroll.scrollY$.pipe(takeUntilDestroyed()).subscribe((y) => {
      this.scrollY = y;
      const fadeDistance = 500;
      this.contentOpacity = Math.max(0, Math.min(1, 1 - y / fadeDistance));
    });
  }

  scrollToHowItWorks() {
    this.scroll.scrollToElement('how-it-works');
  }
}
