import {
  Component,
  Input,
  signal,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule, HbIconComponent],
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.scss',
})
export class KpiCardComponent implements AfterViewInit, OnDestroy {
  @Input() label = '';
  @Input() value = '';
  @Input() iconName = 'wallet';
  @Input() changeText = '';
  @Input() positive = true;
  @Input() accentColor = '#FFD8A9';
  @Input() dimColor = 'rgba(255,216,169,0.15)';
  @Input() showTooltip = false;
  @Input() tooltipTitle = '';
  @Input() tooltipText = '';

  @ViewChild('labelRef') labelRef!: ElementRef<HTMLElement>;

  tooltipVisible = signal(false);
  tooltipAbove = signal(true);

  private resizeObserver?: ResizeObserver;

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  onLabelEnter(): void {
    if (!this.showTooltip) return;
    const el = this.labelRef?.nativeElement;
    if (el) {
      const rect = el.getBoundingClientRect();
      this.tooltipAbove.set(rect.top > 180);
    }
    this.tooltipVisible.set(true);
  }

  onLabelLeave(): void {
    this.tooltipVisible.set(false);
  }

  /** Valor truncado: máximo 9 dígitos visibles, el resto se reemplaza con '...' */
  get displayValue(): string {
    const digits = this.value.replace(/[^0-9]/g, '');
    if (digits.length <= 9) return this.value;
    let digitCount = 0;
    let cutPos = 0;
    for (let i = 0; i < this.value.length; i++) {
      if (/[0-9]/.test(this.value[i])) digitCount++;
      if (digitCount === 9) { cutPos = i + 1; break; }
    }
    return this.value.substring(0, cutPos) + '...';
  }
}
