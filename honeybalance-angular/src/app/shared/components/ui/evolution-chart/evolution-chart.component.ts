import { Component, Input, OnInit, OnChanges, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as d3 from 'd3';
import { COLORS, BORDER_RGBA } from '../../../../core/constants/design-tokens';

export interface ChartDataPoint {
  day: string;
  balance: number;
  balancePrevious: number;
  average: number;
}

@Component({
  selector: 'app-evolution-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './evolution-chart.component.html',
  styleUrls: ['./evolution-chart.component.scss']
})
export class EvolutionChartComponent implements OnInit, OnChanges, AfterViewInit {
  @Input() data: ChartDataPoint[] = [];
  @Input() chartType: 'line' | 'area' | 'bar' = 'area';
  @Input() showComparison = true;
  @Input() showAverage = true;
  @Input() showValues = false;
  @Input() width = 800;
  @Input() height = 280;

  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLDivElement>;

  private svg: any;
  private margin = { top: 20, right: 20, bottom: 30, left: 60 };
  private chartWidth = 0;
  private chartHeight = 0;

  COLORS = COLORS;

  ngOnInit(): void {
    this.chartWidth = this.width - this.margin.left - this.margin.right;
    this.chartHeight = this.height - this.margin.top - this.margin.bottom;
  }

  ngAfterViewInit(): void {
    this.createSvg();
    this.drawChart();
  }

  ngOnChanges(): void {
    if (this.svg) {
      this.updateChart();
    }
  }

  private createSvg(): void {
    // Limpiar SVG existente si hay
    d3.select(this.chartContainer.nativeElement).select('svg').remove();

    // Crear SVG
    this.svg = d3.select(this.chartContainer.nativeElement)
      .append('svg')
      .attr('width', this.width)
      .attr('height', this.height)
      .append('g')
      .attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    // Definir gradientes
    this.createGradients();
  }

  private createGradients(): void {
    const defs = this.svg.append('defs');

    // Gradiente para área principal
    const gradientCurrent = defs.append('linearGradient')
      .attr('id', 'gradient-current')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradientCurrent.append('stop')
      .attr('offset', '5%')
      .attr('stop-color', '#FFD8A9')
      .attr('stop-opacity', 0.3);

    gradientCurrent.append('stop')
      .attr('offset', '95%')
      .attr('stop-color', '#FFD8A9')
      .attr('stop-opacity', 0);

    // Gradiente para área de comparación
    const gradientPrevious = defs.append('linearGradient')
      .attr('id', 'gradient-previous')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    gradientPrevious.append('stop')
      .attr('offset', '5%')
      .attr('stop-color', '#71717A')
      .attr('stop-opacity', 0.2);

    gradientPrevious.append('stop')
      .attr('offset', '95%')
      .attr('stop-color', '#71717A')
      .attr('stop-opacity', 0);
  }

  private drawChart(): void {
    if (!this.data || this.data.length === 0) return;

    // Escalas
    const x = d3.scaleBand()
      .domain(this.data.map(d => d.day))
      .range([0, this.chartWidth])
      .padding(0.3);

    const maxValue = d3.max(this.data, d => Math.max(d.balance, d.balancePrevious, d.average)) || 0;
    const y = d3.scaleLinear()
      .domain([0, maxValue * 1.1])
      .range([this.chartHeight, 0]);

    // Grid
    this.drawGrid(y);

    // Ejes
    this.drawAxes(x, y);

    // Dibujar según tipo
    if (this.chartType === 'bar') {
      this.drawBars(x, y);
      if (this.showAverage) {
        this.drawAverageLine(x, y);
      }
    } else {
      if (this.chartType === 'area' && this.showComparison) {
        this.drawArea(x, y, 'balancePrevious', 'url(#gradient-previous)', '#71717A', 2);
      }
      this.drawArea(x, y, 'balance', this.chartType === 'area' ? 'url(#gradient-current)' : 'none', COLORS.primary, 3);

      if (this.chartType === 'line' && this.showAverage) {
        this.drawAverageLine(x, y);
      }
    }

    // Tooltip
    this.addTooltip(x, y);
  }

  private drawGrid(y: any): void {
    const gridGroup = this.svg.append('g')
      .attr('class', 'grid');

    // Líneas horizontales del grid
    gridGroup.selectAll('line.horizontal')
      .data(y.ticks(5))
      .enter()
      .append('line')
      .attr('class', 'horizontal')
      .attr('x1', 0)
      .attr('x2', this.chartWidth)
      .attr('y1', (d: number) => y(d))
      .attr('y2', (d: number) => y(d))
      .attr('stroke', 'rgba(255, 216, 169, 0.10)')
      .attr('stroke-width', 1);

    // Líneas verticales del grid
    const xTicks = this.data.map(d => d.day);
    gridGroup.selectAll('line.vertical')
      .data(xTicks)
      .enter()
      .append('line')
      .attr('class', 'vertical')
      .attr('x1', (d: string) => {
        const bandwidth = this.chartWidth / this.data.length;
        const index = this.data.findIndex(item => item.day === d);
        return index * bandwidth + bandwidth / 2;
      })
      .attr('x2', (d: string) => {
        const bandwidth = this.chartWidth / this.data.length;
        const index = this.data.findIndex(item => item.day === d);
        return index * bandwidth + bandwidth / 2;
      })
      .attr('y1', 0)
      .attr('y2', this.chartHeight)
      .attr('stroke', 'rgba(255, 216, 169, 0.10)')
      .attr('stroke-width', 1);
  }

  private drawAxes(x: any, y: any): void {
    // Eje X
    const xAxis = d3.axisBottom(x)
      .tickSize(0)
      .tickPadding(10);

    this.svg.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${this.chartHeight})`)
      .call(xAxis)
      .call((g: any) => {
        g.select('.domain')
          .attr('stroke', 'rgba(255, 216, 169, 0.10)');
        g.selectAll('text')
          .attr('fill', '#9CA3AF')
          .attr('font-size', '12px');
      });

    // Eje Y
    const yAxis = d3.axisLeft(y)
      .ticks(5)
      .tickSize(0)
      .tickPadding(10)
      .tickFormat((d: any) => `$${(d / 1000).toFixed(0)}k`);

    this.svg.append('g')
      .attr('class', 'y-axis')
      .call(yAxis)
      .call((g: any) => {
        g.select('.domain')
          .attr('stroke', 'rgba(255, 216, 169, 0.10)');
        g.selectAll('text')
          .attr('fill', '#9CA3AF')
          .attr('font-size', '12px');
      });
  }

  private drawBars(x: any, y: any): void {
    const barGroup = this.svg.append('g').attr('class', 'bars');

    // Barras de comparación (mes anterior)
    if (this.showComparison) {
      barGroup.selectAll('.bar-previous')
        .data(this.data)
        .enter()
        .append('rect')
        .attr('class', 'bar-previous')
        .attr('x', (d: ChartDataPoint) => (x(d.day) || 0))
        .attr('y', (d: ChartDataPoint) => y(d.balancePrevious))
        .attr('width', x.bandwidth())
        .attr('height', (d: ChartDataPoint) => this.chartHeight - y(d.balancePrevious))
        .attr('fill', 'rgba(113, 113, 122, 0.4)')
        .attr('rx', 8)
        .attr('ry', 8);
    }

    // Barras principales (mes actual)
    barGroup.selectAll('.bar-current')
      .data(this.data)
      .enter()
      .append('rect')
      .attr('class', 'bar-current')
      .attr('x', (d: ChartDataPoint) => (x(d.day) || 0) + (this.showComparison ? x.bandwidth() * 0.05 : 0))
      .attr('y', (d: ChartDataPoint) => y(d.balance))
      .attr('width', this.showComparison ? x.bandwidth() * 0.9 : x.bandwidth())
      .attr('height', (d: ChartDataPoint) => this.chartHeight - y(d.balance))
      .attr('fill', COLORS.secondary) // #D4A574
      .attr('rx', 8)
      .attr('ry', 8)
      .on('mouseenter', (event: any, d: any) => {
        d3.select(event.currentTarget)
          .attr('fill', COLORS.primaryHover) // #E8BD8B
          .attr('stroke', COLORS.primary) // #FFD8A9
          .attr('stroke-width', 2)
          .style('filter', 'brightness(1.1)');
      })
      .on('mouseleave', (event: any, d: any) => {
        d3.select(event.currentTarget)
          .attr('fill', COLORS.secondary)
          .attr('stroke', 'none')
          .style('filter', 'none');
      });

    // Labels de valores (si está activado)
    if (this.showValues) {
      barGroup.selectAll('.bar-label')
        .data(this.data)
        .enter()
        .append('text')
        .attr('class', 'bar-label')
        .attr('x', (d: ChartDataPoint) => (x(d.day) || 0) + x.bandwidth() / 2)
        .attr('y', (d: ChartDataPoint) => y(d.balance) - 5)
        .attr('text-anchor', 'middle')
        .attr('fill', COLORS.secondary)
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .text((d: ChartDataPoint) => `$${(d.balance / 1000).toFixed(0)}k`);
    }
  }

  private drawArea(x: any, y: any, dataKey: keyof ChartDataPoint, fillColor: string, strokeColor: string, strokeWidth: number): void {
    const xPoint = (d: ChartDataPoint) => {
      const bandwidth = this.chartWidth / this.data.length;
      const index = this.data.indexOf(d);
      return index * bandwidth + bandwidth / 2;
    };

    // Línea
    const line = d3.line<ChartDataPoint>()
      .x(d => xPoint(d))
      .y(d => y(d[dataKey]))
      .curve(d3.curveMonotoneX);

    this.svg.append('path')
      .datum(this.data)
      .attr('class', `line-${dataKey}`)
      .attr('fill', 'none')
      .attr('stroke', strokeColor)
      .attr('stroke-width', strokeWidth)
      .attr('d', line);

    // Área (solo si fillColor no es 'none')
    if (fillColor !== 'none') {
      const area = d3.area<ChartDataPoint>()
        .x(d => xPoint(d))
        .y0(this.chartHeight)
        .y1(d => y(d[dataKey]))
        .curve(d3.curveMonotoneX);

      this.svg.append('path')
        .datum(this.data)
        .attr('class', `area-${dataKey}`)
        .attr('fill', fillColor)
        .attr('d', area);
    }

    // Puntos invisibles para hover
    this.svg.selectAll(`.point-${dataKey}`)
      .data(this.data)
      .enter()
      .append('circle')
      .attr('class', `point-${dataKey}`)
      .attr('cx', (d: ChartDataPoint) => xPoint(d))
      .attr('cy', (d: ChartDataPoint) => y(d[dataKey]))
      .attr('r', 0)
      .attr('fill', strokeColor)
      .on('mouseenter', (event: any) => {
        d3.select(event.currentTarget)
          .transition()
          .duration(200)
          .attr('r', 6);
      })
      .on('mouseleave', (event: any) => {
        d3.select(event.currentTarget)
          .transition()
          .duration(200)
          .attr('r', 0);
      });
  }

  private drawAverageLine(x: any, y: any): void {
    const avgValue = this.data[0].average;

    this.svg.append('line')
      .attr('class', 'average-line')
      .attr('x1', 0)
      .attr('x2', this.chartWidth)
      .attr('y1', y(avgValue))
      .attr('y2', y(avgValue))
      .attr('stroke', '#c084fc')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '5,5');
  }

  private addTooltip(x: any, y: any): void {
    const tooltip = d3.select(this.chartContainer.nativeElement)
      .append('div')
      .attr('class', 'chart-tooltip')
      .style('position', 'absolute')
      .style('visibility', 'hidden')
      .style('background-color', '#0E0E14')
      .style('border', '1px solid rgba(255, 216, 169, 0.25)')
      .style('border-radius', '12px')
      .style('padding', '12px')
      .style('font-size', '12px')
      .style('color', COLORS.textPrimary)
      .style('pointer-events', 'none')
      .style('z-index', '1000');

    const xPoint = (d: ChartDataPoint) => {
      const bandwidth = this.chartWidth / this.data.length;
      const index = this.data.indexOf(d);
      return index * bandwidth + bandwidth / 2;
    };

    // Overlay invisible para detectar hover
    this.svg.append('g')
      .selectAll('rect.overlay')
      .data(this.data)
      .enter()
      .append('rect')
      .attr('class', 'overlay')
      .attr('x', (d: ChartDataPoint, i: number) => {
        const bandwidth = this.chartWidth / this.data.length;
        return i * bandwidth;
      })
      .attr('y', 0)
      .attr('width', this.chartWidth / this.data.length)
      .attr('height', this.chartHeight)
      .attr('fill', 'transparent')
      .on('mouseenter', (event: any, d: ChartDataPoint) => {
        tooltip
          .style('visibility', 'visible')
          .html(`
            <div style="color: ${COLORS.textPrimary}">
              <strong>Día ${d.day}</strong><br/>
              Balance: ${this.formatCurrency(d.balance)}<br/>
              ${this.showComparison ? `Anterior: ${this.formatCurrency(d.balancePrevious)}<br/>` : ''}
              ${this.showAverage ? `Promedio: ${this.formatCurrency(d.average)}` : ''}
            </div>
          `);
      })
      .on('mousemove', (event: any) => {
        const containerRect = this.chartContainer.nativeElement.getBoundingClientRect();
        tooltip
          .style('top', `${event.clientY - containerRect.top - 80}px`)
          .style('left', `${event.clientX - containerRect.left + 10}px`);
      })
      .on('mouseleave', () => {
        tooltip.style('visibility', 'hidden');
      });
  }

  private updateChart(): void {
    // Limpiar y redibujar
    d3.select(this.chartContainer.nativeElement).select('svg').remove();
    d3.select(this.chartContainer.nativeElement).select('.chart-tooltip').remove();
    this.createSvg();
    this.drawChart();
  }

  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  }
}
