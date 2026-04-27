import {
  Component,
  Input,
  signal,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';

@Component({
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
}
