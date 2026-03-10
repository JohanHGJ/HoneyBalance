import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ChangeDetectorRef,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import * as d3 from 'd3';
import { CustomTemplateUse } from '../../../../../core/models/template.models';

// ── Shared types exported for use in BalanceViewComponent ──────────────────

export interface ChartDataPoint {
  name: string;
  fullDate?: string;
  Ingresos: number;
  Gastos: number;
  usesCount: number;
  uses?: CustomTemplateUse[];
}

export type ViewMode   = 'weekly' | 'monthly' | 'yearly';
export type DataFilter = 'all' | 'ingresos' | 'gastos';

type SerieKey = 'Ingresos' | 'Gastos';

@Component({
  selector: 'app-activity-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-chart.component.html',
  styleUrl: './activity-chart.component.scss',
})
export class ActivityChartComponent implements AfterViewInit, OnChanges, OnDestroy {

  // ── Inputs ─────────────────────────────────────────────────────────────────
  @Input() chartData:      ChartDataPoint[] = [];
  @Input() viewMode:       ViewMode   = 'weekly';
  @Input() dataFilter:     DataFilter = 'all';
  @Input() selectedWeek:   number = 0;
  @Input() selectedMonth:  number = new Date().getMonth();
  @Input() selectedYear:   number = new Date().getFullYear();
  @Input() formatCurrency!: (value: number) => string;

  // ── Outputs ────────────────────────────────────────────────────────────────
  @Output() daySelected      = new EventEmitter<string>();
  @Output() weekChanged      = new EventEmitter<number>();
  @Output() monthChanged     = new EventEmitter<{ month: number; year: number }>();
  @Output() yearChanged      = new EventEmitter<number>();
  @Output() viewModeChanged  = new EventEmitter<ViewMode>();
  @Output() dataFilterChanged = new EventEmitter<DataFilter>();

  // ── View refs ──────────────────────────────────────────────────────────────
  @ViewChild('chartContainer') chartContainer!: ElementRef<HTMLDivElement>;

  // ── Tooltip state (driven by Angular bindings) ─────────────────────────────
  tooltipVisible = false;
  tooltipX = 0;
  tooltipY = 0;
  tooltipData: {
    name: string;
    series: { label: string; value: number }[];
    usesCount: number;
  } | null = null;

  // ── Constants ──────────────────────────────────────────────────────────────
  private readonly margin = { top: 20, right: 30, left: 55, bottom: 30 };
  private readonly barRadius = 8;
  private readonly maxBarWidth = 60;

  readonly monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];

  readonly viewModes: { value: ViewMode; label: string }[] = [
    { value: 'weekly',  label: 'Semanal' },
    { value: 'monthly', label: 'Mensual' },
    { value: 'yearly',  label: 'Anual'   },
  ];

  readonly dataFilters: { value: DataFilter; label: string }[] = [
    { value: 'all',       label: 'Todo' },
    { value: 'ingresos',  label: 'Ingresos' },
    { value: 'gastos',    label: 'Gastos' },
  ];

  private resizeObserver!: ResizeObserver;

  constructor(private cdr: ChangeDetectorRef, private ngZone: NgZone) {}

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngAfterViewInit(): void {
    this.initChart();
    this.resizeObserver = new ResizeObserver(() => this.renderChart());
    this.resizeObserver.observe(this.chartContainer.nativeElement);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.chartContainer?.nativeElement) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  // ── Dimensions ────────────────────────────────────────────────────────────

  private get containerWidth(): number {
    return this.chartContainer.nativeElement.clientWidth || 600;
  }

  private get chartWidth(): number {
    return this.containerWidth - this.margin.left - this.margin.right;
  }

  private get chartHeight(): number {
    return 300 - this.margin.top - this.margin.bottom;
  }

  // ── Header helpers ────────────────────────────────────────────────────────

  getTitle(): string {
    if (this.viewMode === 'weekly')  return 'Actividad Semanal';
    if (this.viewMode === 'monthly') return 'Actividad Mensual';
    return 'Actividad Anual';
  }

  getPeriodLabel(): string {
    if (this.viewMode === 'weekly') {
      if (this.selectedWeek === 0) return 'Semana Actual';
      return `${this.selectedWeek} ${this.selectedWeek === 1 ? 'semana' : 'semanas'} atrás`;
    }
    if (this.viewMode === 'monthly') {
      return `${this.monthNames[this.selectedMonth]} ${this.selectedYear}`;
    }
    return String(this.selectedYear);
  }

  isNextDisabled(): boolean {
    return this.viewMode === 'weekly' && this.selectedWeek === 0;
  }

  // ── Period navigation ─────────────────────────────────────────────────────

  prevPeriod(): void {
    if (this.viewMode === 'weekly') {
      this.weekChanged.emit(this.selectedWeek + 1);
    } else if (this.viewMode === 'monthly') {
      if (this.selectedMonth === 0) {
        this.monthChanged.emit({ month: 11, year: this.selectedYear - 1 });
      } else {
        this.monthChanged.emit({ month: this.selectedMonth - 1, year: this.selectedYear });
      }
    } else {
      this.yearChanged.emit(this.selectedYear - 1);
    }
  }

  nextPeriod(): void {
    if (this.viewMode === 'weekly') {
      if (this.selectedWeek > 0) {
        this.weekChanged.emit(Math.max(0, this.selectedWeek - 1));
      }
    } else if (this.viewMode === 'monthly') {
      if (this.selectedMonth === 11) {
        this.monthChanged.emit({ month: 0, year: this.selectedYear + 1 });
      } else {
        this.monthChanged.emit({ month: this.selectedMonth + 1, year: this.selectedYear });
      }
    } else {
      this.yearChanged.emit(this.selectedYear + 1);
    }
  }

  // ── D3 Core ────────────────────────────────────────────────────────────────

  private initChart(): void {
    d3.select(this.chartContainer.nativeElement).select('svg').remove();

    const svg = d3
      .select(this.chartContainer.nativeElement)
      .append('svg')
      .attr('width', '100%')
      .attr('height', 300)
      .style('overflow', 'visible');

    svg
      .append('g')
      .attr('class', 'chart-group')
      .attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    this.renderChart();
  }

  private renderChart(): void {
    const group = d3
      .select(this.chartContainer.nativeElement)
      .select<SVGGElement>('g.chart-group');

    if (!group.node()) {
      this.initChart();
      return;
    }

    const W    = this.chartWidth;
    const H    = this.chartHeight;
    const data = this.chartData;

    const activeSeries: SerieKey[] =
      this.dataFilter === 'ingresos' ? ['Ingresos'] :
      this.dataFilter === 'gastos'   ? ['Gastos']   :
      ['Ingresos', 'Gastos'];

    // ── Scales ──────────────────────────────────────────────────────────────

    const x0 = d3
      .scaleBand<string>()
      .domain(data.map(d => d.name))
      .range([0, W])
      .paddingInner(0.25)
      .paddingOuter(0.1);

    const x1 = d3
      .scaleBand<string>()
      .domain(activeSeries)
      .range([0, x0.bandwidth()])
      .padding(0.08);

    const maxValue =
      d3.max(data, d =>
        Math.max(
          activeSeries.includes('Ingresos') ? d.Ingresos : 0,
          activeSeries.includes('Gastos')   ? d.Gastos   : 0,
        ),
      ) ?? 0;

    const y = d3
      .scaleLinear()
      .domain([0, maxValue === 0 ? 100 : maxValue * 1.15])
      .nice()
      .range([H, 0]);

    // ── Clear previous ───────────────────────────────────────────────────────
    group.selectAll('*').remove();

    // ── Horizontal grid ──────────────────────────────────────────────────────
    group
      .append('g')
      .attr('class', 'grid')
      .call(
        d3.axisLeft(y)
          .ticks(5)
          .tickSize(-W)
          .tickFormat(() => ''),
      )
      .call(g => g.select('.domain').remove())
      .call(g =>
        g.selectAll('.tick line')
          .attr('stroke', 'rgba(255, 216, 169, 0.10)')
          .attr('stroke-width', 1),
      );

    // ── X axis ───────────────────────────────────────────────────────────────
    group
      .append('g')
      .attr('class', 'axis-x')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(x0).tickSize(0))
      .call(g => g.select('.domain').attr('stroke', 'rgba(255, 216, 169, 0.10)'))
      .call(g =>
        g.selectAll<SVGTextElement, unknown>('.tick text')
          .attr('fill', '#9CA3AF')
          .attr('font-size', '13px')
          .attr('dy', '1.2em'),
      );

    // ── Y axis ───────────────────────────────────────────────────────────────
    group
      .append('g')
      .attr('class', 'axis-y')
      .call(
        d3.axisLeft(y)
          .ticks(5)
          .tickFormat(v => `$${v}`),
      )
      .call(g => g.select('.domain').attr('stroke', 'rgba(255, 216, 169, 0.10)'))
      .call(g =>
        g.selectAll<SVGTextElement, unknown>('.tick text')
          .attr('fill', '#9CA3AF')
          .attr('font-size', '13px'),
      )
      .call(g =>
        g.selectAll<SVGLineElement, unknown>('.tick line')
          .attr('stroke', 'rgba(255, 216, 169, 0.10)'),
      );

    // ── Color map ─────────────────────────────────────────────────────────────
    const colorMap: Record<SerieKey, string> = {
      Ingresos: '#4ade80',
      Gastos:   '#f87171',
    };
    const hoverMap: Record<SerieKey, string> = {
      Ingresos: '#86efac',
      Gastos:   '#fca5a5',
    };

    // ── Category groups ──────────────────────────────────────────────────────
    const categoryGroups = group
      .selectAll<SVGGElement, ChartDataPoint>('.category')
      .data(data)
      .join('g')
      .attr('class', 'category')
      .attr('transform', d => `translate(${x0(d.name)},0)`);

    const self      = this;
    const isWeekly  = this.viewMode === 'weekly';
    const roundedTopBar = this.makeRoundedPath.bind(this);

    // ── Bars ─────────────────────────────────────────────────────────────────
    activeSeries.forEach(serie => {
      const normal = colorMap[serie];
      const hover  = hoverMap[serie];

      const paths = categoryGroups
        .append('path')
        .attr('class', `bar bar-${serie.toLowerCase()}`)
        .attr('fill', normal)
        .style('cursor', isWeekly ? 'pointer' : 'default')
        .on('mouseenter', function(event: MouseEvent, d: ChartDataPoint) {
          d3.select(this).transition().duration(150).attr('fill', hover);
          self.ngZone.run(() => {
            self.showTooltip(event, d, activeSeries);
            self.cdr.markForCheck();
          });
        })
        .on('mousemove', (event: MouseEvent) => {
          self.ngZone.run(() => {
            self.moveTooltip(event);
            self.cdr.markForCheck();
          });
        })
        .on('mouseleave', function(event: MouseEvent) {
          d3.select(this).transition().duration(150).attr('fill', normal);
          self.ngZone.run(() => {
            self.hideTooltip();
            self.cdr.markForCheck();
          });
        })
        .on('click', function(_event: MouseEvent, d: ChartDataPoint) {
          if (isWeekly && d.fullDate) {
            self.ngZone.run(() => {
              self.daySelected.emit(d.fullDate!);
            });
          }
        });

      // animated entrance via attrTween
      paths
        .transition()
        .duration(500)
        .ease(d3.easeQuadOut)
        .attrTween('d', function(this: SVGPathElement, d: ChartDataPoint) {
          const rawW  = x1.bandwidth();
          const w     = Math.min(rawW, self.maxBarWidth);
          const xOff  = (x1(serie) ?? 0) + (rawW - w) / 2;
          const val   = d[serie] as number;
          const finalH = H - y(val);
          const interp = d3.interpolateNumber(0, finalH);
          return (t: number) => {
            const h = interp(t);
            if (h <= 0) return '';
            return roundedTopBar(xOff, H - h, w, h, self.barRadius);
          };
        });
    });

    // ── Legend ────────────────────────────────────────────────────────────────
    this.renderLegend(group, activeSeries, colorMap, W, H);
  }

  private makeRoundedPath(
    x: number, y: number, w: number, h: number, r: number,
  ): string {
    const safeR = Math.min(r, h / 2, w / 2);
    return (
      `M ${x},${y + safeR} ` +
      `Q ${x},${y} ${x + safeR},${y} ` +
      `L ${x + w - safeR},${y} ` +
      `Q ${x + w},${y} ${x + w},${y + safeR} ` +
      `L ${x + w},${y + h} ` +
      `L ${x},${y + h} Z`
    );
  }

  private renderLegend(
    svg: d3.Selection<SVGGElement, unknown, null, undefined>,
    activeSeries: SerieKey[],
    colorMap: Record<SerieKey, string>,
    W: number,
    H: number,
  ): void {
    const legendGroup = svg
      .append('g')
      .attr('class', 'legend')
      .attr('transform', `translate(0, ${H + 40})`);

    const itemWidth   = 100;
    const totalWidth  = activeSeries.length * itemWidth;
    const startX      = (W - totalWidth) / 2;

    activeSeries.forEach((serie, i) => {
      const g = legendGroup
        .append('g')
        .attr('transform', `translate(${startX + i * itemWidth}, 0)`);

      g.append('rect')
        .attr('width', 14)
        .attr('height', 14)
        .attr('rx', 3)
        .attr('fill', colorMap[serie]);

      g.append('text')
        .attr('x', 20)
        .attr('y', 11)
        .attr('fill', '#d4d4d8')
        .attr('font-size', '13px')
        .text(serie);
    });
  }

  // ── Tooltip ───────────────────────────────────────────────────────────────

  private showTooltip(
    event: MouseEvent,
    d: ChartDataPoint,
    activeSeries: SerieKey[],
  ): void {
    this.tooltipVisible = true;
    this.tooltipData = {
      name: d.name,
      series: activeSeries.map(s => ({ label: s, value: d[s] as number })),
      usesCount: d.usesCount,
    };
    this.moveTooltip(event);
  }

  private moveTooltip(event: MouseEvent): void {
    const rect = this.chartContainer.nativeElement.getBoundingClientRect();
    let x = event.clientX - rect.left + 12;
    let y = event.clientY - rect.top - 20;
    if (x + 220 > rect.width) x = x - 240;
    this.tooltipX = x;
    this.tooltipY = y;
  }

  private hideTooltip(): void {
    this.tooltipVisible = false;
  }
}
