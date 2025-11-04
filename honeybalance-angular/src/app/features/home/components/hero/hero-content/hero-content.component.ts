import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ScrollService } from '../../../../../core/services/scroll.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-hero-content',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './hero-content.component.html',
  styleUrls: ['./hero-content.component.scss'],
})
export class HeroContentComponent {
  private scroll = inject(ScrollService);

  @Output() registerClick = new EventEmitter<void>();

  scrollY = 0;
  contentOpacity = 1;
  dashboardImageUrl = 'https://images.unsplash.com/photo-1748609278627-4b0e483b9b70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW5hbmNpYWwlMjBkYXNoYm9hcmQlMjBhbmFseXRpY3N8ZW58MXx8fHwxNzYxODMxOTI0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral';

  constructor() {
    this.scroll.scrollY$
      .pipe(takeUntilDestroyed())
      .subscribe((y) => {
        this.scrollY = y;
        const fadeDistance = 500;
        this.contentOpacity = Math.max(0, Math.min(1, 1 - y / fadeDistance));
      });
  }

  scrollToHowItWorks() {
    this.scroll.scrollToElement('how-it-works');
  }
}
