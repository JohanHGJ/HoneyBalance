import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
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
      <!-- Grafica placeholder -->
      <div class="skeleton-block skeleton-panel-chart"></div>
      <!-- Transacciones panel -->
      <div class="skeleton-block skeleton-panel-tx"></div>
    </div>
  `,
  styleUrl: './mi-resumen-skeleton.component.scss',
})
export class MiResumenSkeletonComponent {}
