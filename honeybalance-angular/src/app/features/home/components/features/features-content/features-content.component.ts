import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';
import { Float3dDirective } from './float3d.directive';
import { CardComponent } from './card.component';
import { MiniCardComponent } from './mini-card.component';
import { BackgroundParticlesComponent } from './background-particles.component';
import { HUB_DATA } from './dashboard.hub.data';

@Component({
  selector: 'app-features-content',
  standalone: true,
  imports: [
    CommonModule,
    InViewportDirective,
    Float3dDirective,
    CardComponent,
    MiniCardComponent,
    BackgroundParticlesComponent,
  ],
  templateUrl: './features-content.component.html',
  styleUrls: ['./features-content.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeaturesContentComponent implements AfterViewInit, OnDestroy {
  hub = HUB_DATA;
  hubExtraClasses = [
    'w-60',
    'border-[#f6c667]/20',
    'hover:border-[#f6c667]/40',
    'shadow-[0_0_60px_rgba(246,198,103,0.12)]',
  ];

  @ViewChild('hubWrapper', { static: true }) hubWrapper!: ElementRef<HTMLElement>;
  private observer?: IntersectionObserver;

  constructor(
    private ngZone: NgZone,
    private cd: ChangeDetectorRef,
  ) {}

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('animate-in');
              this.observer?.unobserve(entry.target);
              this.ngZone.run(() => this.cd.markForCheck());
            }
          });
        },
        { threshold: 0.1 },
      );
      this.observer.observe(this.hubWrapper.nativeElement);
    });
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}
