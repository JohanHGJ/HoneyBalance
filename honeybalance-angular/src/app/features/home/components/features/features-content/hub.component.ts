import { Component, ChangeDetectionStrategy } from '@angular/core';
import { InViewportDirective } from '../../../../../shared/directives/in-viewport.directive';

@Component({
  selector: 'app-hub',
  standalone: true,
  imports: [InViewportDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="hub-wrapper"
      appInViewport
      [appInViewportThreshold]="0.2"
      [appInViewportOnce]="true"
    >
      <div class="hub">
        <img
          src="/logo-landing.webp"
          alt="HoneyBalance"
          class="w-40 h-40 object-contain hub-logo"
          loading="lazy"
        />
      </div>
    </div>
  `,
  styles: [
    `
      .hub-wrapper {
        opacity: 0;
        transform: scale(0.8);
      }
      .hub-wrapper.in-view {
        animation: hubEnter 800ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }
      @keyframes hubEnter {
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      .hub {
        display: flex;
        align-items: center;
        justify-content: center;
        animation: hubBreathe 3s ease-in-out infinite;
      }
      @keyframes hubBreathe {
        0%,
        100% {
          transform: scale(1);
        }
        50% {
          transform: scale(1.05);
        }
      }
      .hub-logo {
        filter: drop-shadow(0 0 10px rgba(246, 198, 103, 0.3));
      }
    `,
  ],
})
export class HubComponent {}
