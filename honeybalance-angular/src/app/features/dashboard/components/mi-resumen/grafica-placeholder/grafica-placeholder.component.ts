import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-grafica-placeholder',
  standalone: true,
  template: `
    <div class="panel-card">
      <div class="panel-header">
        <div>
          <h3 class="panel-title">Ingresos vs Gastos vs Ahorro</h3>
          <p class="panel-subtitle">Últimos 6 meses</p>
        </div>
      </div>
      <div class="chart-body"></div>
    </div>
  `,
  styles: [`
    .panel-card {
      border: 1px solid rgba(255, 216, 169, 0.18);
      border-radius: 20px;
      background: transparent;
      box-shadow: inset 0 1px 0 rgba(255, 216, 169, 0.15);
      overflow: hidden;
    }

    .panel-header {
      padding: 20px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    .panel-title {
      font-size: 16px;
      font-weight: 700;
      color: #F5F5F5;
      margin: 0 0 2px 0;
    }

    .panel-subtitle {
      font-size: 13px;
      font-weight: 400;
      color: #A1A1B5;
      margin: 0;
    }

    .chart-body {
      height: 240px;
    }
  `],
})
export class GraficaPlaceholderComponent {}
