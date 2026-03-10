import { Component } from '@angular/core';

@Component({
  selector: 'app-mi-resumen-skeleton',
  standalone: true,
  template: `
    <div class="skeleton-wrapper">
      <!-- KPI cards row -->
      <div class="skeleton-kpi-row">
        <div class="skeleton-block skeleton-kpi"></div>
        <div class="skeleton-block skeleton-kpi"></div>
        <div class="skeleton-block skeleton-kpi"></div>
        <div class="skeleton-block skeleton-kpi"></div>
      </div>
      <!-- Metas panel -->
      <div class="skeleton-block skeleton-panel-metas"></div>
      <!-- Grafica placeholder -->
      <div class="skeleton-block skeleton-panel-chart"></div>
      <!-- Transacciones panel -->
      <div class="skeleton-block skeleton-panel-tx"></div>
    </div>
  `,
  styles: [`
    .skeleton-wrapper {
      display: flex;
      flex-direction: column;
      gap: 28px;
      max-width: 80rem;
      margin: 0 auto;
      padding: 0 4px;
    }

    .skeleton-kpi-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 16px;

      @media (max-width: 1023px) and (min-width: 640px) {
        grid-template-columns: repeat(2, 1fr);
      }

      @media (max-width: 639px) {
        grid-template-columns: 1fr;
      }
    }

    .skeleton-block {
      border-radius: 20px;
      border: 1px solid rgba(255, 216, 169, 0.18);
      background: linear-gradient(
        90deg,
        rgba(255, 255, 255, 0.04) 25%,
        rgba(255, 255, 255, 0.08) 50%,
        rgba(255, 255, 255, 0.04) 75%
      );
      background-size: 200% 100%;
      animation: skeletonPulse 1.6s ease-in-out infinite;
    }

    .skeleton-kpi      { height: 140px; }
    .skeleton-panel-metas { height: 220px; }
    .skeleton-panel-chart { height: 240px; }
    .skeleton-panel-tx    { height: 320px; }

    @keyframes skeletonPulse {
      0%   { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `],
})
export class MiResumenSkeletonComponent {}
