import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewInit,
  ElementRef,
  ViewChild,
  Input,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as d3 from 'd3';

export interface PuntoFlujo {
  mes: string;
  fecha: Date;
  ingresos: number;
  gastos: number;
  ahorro: number;
}

interface Serie {
  key: keyof PuntoFlujo;
  label: string;
  color: string;
}

@Component({
  selector: 'app-grafica-flujo',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="panel-card">
      <!-- Cabecera del panel -->
      <div class="panel-header">
        <div>
          <h3 class="panel-title">Ingresos vs Gastos vs Ahorro</h3>
          <p class="panel-subtitle">Últimos 6 meses</p>
        </div>
        <div class="leyenda">
          @for (s of series; track s.key) {
            <span class="leyenda-item">
              <span class="leyenda-dot" [style.background]="s.color"></span>
              {{ s.label }}
            </span>
          }
        </div>
      </div>

      <!-- Cuerpo -->
      @if (!datos || datos.length === 0) {
        <div class="empty-state">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4A4A4A" stroke-width="1.5">
            <path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>
          </svg>
          <p class="empty-text">Sin datos para mostrar</p>
          <span class="empty-sub">Registra transacciones para ver tu flujo financiero</span>
        </div>
      } @else {
        <div #chartContainer class="chart-wrapper">
          <svg #svgEl aria-label="Gráfica de flujo financiero mensual" role="img"></svg>
          <div #tooltipEl class="chart-tooltip" [class.visible]="tooltipVisible">
            <p class="tooltip-mes">{{ tooltipData?.mes }}</p>
            @for (s of series; track s.key) {
              <div class="tooltip-row">
                <span class="tooltip-dot" [style.background]="s.color"></span>
                <span class="tooltip-label">{{ s.label }}:</span>
                <span class="tooltip-val">{{ formatCurrency(getVal(tooltipData, s.key)) }}</span>
              </div>
            }
          </div>
        </div>
      }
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
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 20px 24px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      flex-wrap: wrap;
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

    .leyenda {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }

    .leyenda-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #A1A1B5;
    }

    .leyenda-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .chart-wrapper {
      position: relative;
      width: 100%;
      padding: 16px 20px 20px;
      box-sizing: border-box;
    }

    svg {
      width: 100%;
      display: block;
      overflow: visible;
    }

    .chart-tooltip {
      position: absolute;
      background: #0D0D0D;
      border: 1px solid rgba(255, 216, 169, 0.28);
      border-radius: 10px;
      padding: 10px 14px;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.15s ease;
      z-index: 10;
      min-width: 170px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);

      &.visible { opacity: 1; }
    }

    .tooltip-mes {
      font-size: 11px;
      color: #A1A1B5;
      margin: 0 0 8px 0;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .tooltip-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
      font-size: 12px;

      &:last-child { margin-bottom: 0; }
    }

    .tooltip-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
    .tooltip-label { color: #A1A1B5; flex: 1; }
    .tooltip-val { color: #F5F5F5; font-variant-numeric: tabular-nums; font-weight: 600; }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 48px 24px;
      gap: 8px;
      text-align: center;
      min-height: 240px;
    }

    .empty-text { color: #A1A1B5; margin: 0; font-size: 14px; }
    .empty-sub  { color: #4A4A4A; font-size: 12px; }
  `],
})
export class GraficaFlujoComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('svgEl', { static: false })       svgRef!: ElementRef<SVGSVGElement>;
  @ViewChild('chartContainer', { static: false }) containerRef!: ElementRef<HTMLDivElement>;
  @ViewChild('tooltipEl', { static: false })   tooltipRef!: ElementRef<HTMLDivElement>;

  @Input() datos: PuntoFlujo[] = [];
  @Input() moneda = 'MXN';
  @Input() altura = 240;

  tooltipVisible = false;
  tooltipData: PuntoFlujo | null = null;

  private cdr = inject(ChangeDetectorRef);
  private resizeObserver!: ResizeObserver;
  private rendered = false;

  series: Serie[] = [
    { key: 'ingresos', label: 'Ingresos', color: '#10B981' },
    { key: 'gastos',   label: 'Gastos',   color: '#F43F5E' },
    { key: 'ahorro',   label: 'Ahorro',   color: '#FFD8A9' },
  ];

  ngAfterViewInit(): void {
    this.rendered = true;
    if (this.datos?.length) this.renderChart();

    this.resizeObserver = new ResizeObserver(() => {
      if (this.datos?.length) this.renderChart();
    });
    if (this.containerRef) {
      this.resizeObserver.observe(this.containerRef.nativeElement);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.rendered && changes['datos'] && this.datos?.length) {
      setTimeout(() => this.renderChart(), 0);
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  getVal(d: PuntoFlujo | null, key: keyof PuntoFlujo): number {
    if (!d) return 0;
    return d[key] as number;
  }

  formatCurrency(value: number): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: this.moneda || 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }

  private renderChart(): void {
    if (!this.svgRef || !this.containerRef) return;
    const svgEl      = this.svgRef.nativeElement;
    const containerEl = this.containerRef.nativeElement;
    const tooltipEl  = this.tooltipRef?.nativeElement;

    d3.select(svgEl).selectAll('*').remove();

    const totalWidth  = containerEl.clientWidth || 600;
    const totalHeight = this.altura;
    const margin = { top: 12, right: 20, bottom: 36, left: 60 };
    const width  = totalWidth  - margin.left - margin.right;
    const height = totalHeight - margin.top  - margin.bottom;

    if (width <= 0 || height <= 0) return;

    const svg = d3.select(svgEl)
      .attr('width',  totalWidth)
      .attr('height', totalHeight);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Definir gradientes
    const defs = svg.append('defs');
    const gradientColors: Record<string, string> = {
      ingresos: '#10B981',
      gastos:   '#F43F5E',
      ahorro:   '#FFD8A9',
    };

    Object.entries(gradientColors).forEach(([key, color]) => {
      const grad = defs.append('linearGradient')
        .attr('id', `hb-grad-${key}`)
        .attr('x1', '0%').attr('y1', '0%')
        .attr('x2', '0%').attr('y2', '100%');
      grad.append('stop').attr('offset', '0%')
        .attr('stop-color', color).attr('stop-opacity', 0.22);
      grad.append('stop').attr('offset', '100%')
        .attr('stop-color', color).attr('stop-opacity', 0.02);
    });

    // Escalas
    const xScale = d3.scalePoint<string>()
      .domain(this.datos.map(d => d.mes))
      .range([0, width])
      .padding(0.3);

    const maxVal = d3.max(this.datos, d =>
      Math.max(d.ingresos, d.gastos, d.ahorro)
    ) ?? 0;

    const yDomain = maxVal === 0 ? [0, 1000] : [0, maxVal * 1.18];
    const yScale = d3.scaleLinear()
      .domain(yDomain)
      .range([height, 0])
      .nice();

    // Grid horizontal
    const yTicks = yScale.ticks(5);
    g.append('g').selectAll('line.grid')
      .data(yTicks).enter().append('line')
      .attr('class', 'grid')
      .attr('x1', 0).attr('x2', width)
      .attr('y1', d => yScale(d)).attr('y2', d => yScale(d))
      .attr('stroke', 'rgba(255,255,255,0.05)')
      .attr('stroke-dasharray', '4 4');

    // Eje X
    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .call(ax => ax.select('.domain').attr('stroke', 'rgba(255,255,255,0.06)'))
      .call(ax => ax.selectAll('text')
        .attr('fill', '#A1A1B5').attr('dy', '1.4em').style('font-size', '11px'));

    // Eje Y
    g.append('g')
      .call(
        d3.axisLeft(yScale)
          .ticks(5).tickSize(0)
          .tickFormat(v => {
            const n = +v;
            if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
            if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
            return `${n}`;
          })
      )
      .call(ax => ax.select('.domain').remove())
      .call(ax => ax.selectAll('text')
        .attr('fill', '#A1A1B5').attr('dx', '-4px').style('font-size', '11px'));

    // Renderizar cada serie
    this.series.forEach(({ key, color }) => {
      const areaGen = d3.area<PuntoFlujo>()
        .x(d => xScale(d.mes)!)
        .y0(height)
        .y1(d => yScale(d[key] as number))
        .curve(d3.curveCatmullRom.alpha(0.5));

      const lineGen = d3.line<PuntoFlujo>()
        .x(d => xScale(d.mes)!)
        .y(d => yScale(d[key] as number))
        .curve(d3.curveCatmullRom.alpha(0.5));

      // Área rellena
      g.append('path').datum(this.datos)
        .attr('d', areaGen)
        .attr('fill', `url(#hb-grad-${key})`);

      // Línea
      g.append('path').datum(this.datos)
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', 2)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round');

      // Puntos
      g.selectAll(`.dot-${key}`)
        .data(this.datos).enter().append('circle')
        .attr('class', `dot-${key}`)
        .attr('cx', d => xScale(d.mes)!)
        .attr('cy', d => yScale(d[key] as number))
        .attr('r', 3.5)
        .attr('fill', color)
        .attr('stroke', '#000')
        .attr('stroke-width', 1.5);
    });

    // Línea vertical de hover
    const hoverLine = g.append('line')
      .attr('stroke', 'rgba(255,216,169,0.3)')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '4 3')
      .attr('y1', 0).attr('y2', height)
      .attr('opacity', 0);

    // Overlay para eventos de mouse
    const mesKeys = this.datos.map(d => d.mes);
    const stepW = width / (this.datos.length > 1 ? this.datos.length - 1 : 1);

    g.append('rect')
      .attr('width', width).attr('height', height)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove', (event: MouseEvent) => {
        const [mx] = d3.pointer(event);
        const idx = Math.max(0, Math.min(this.datos.length - 1, Math.round(mx / stepW)));
        const d = this.datos[idx];
        if (!d) return;

        const cx = xScale(d.mes)!;
        hoverLine.attr('x1', cx).attr('x2', cx).attr('opacity', 1);

        if (tooltipEl) {
          this.tooltipData = d;
          this.tooltipVisible = true;
          this.cdr.markForCheck();

          const svgRect = svgEl.getBoundingClientRect();
          let left = event.clientX - svgRect.left - margin.left + 16;
          if (left + 190 > totalWidth) left = event.clientX - svgRect.left - margin.left - 190;
          tooltipEl.style.left = `${left}px`;
          tooltipEl.style.top  = `${event.offsetY - 40}px`;
        }
      })
      .on('mouseleave', () => {
        hoverLine.attr('opacity', 0);
        this.tooltipVisible = false;
        this.cdr.markForCheck();
      });
  }
}
