import { Component, input, signal, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ui-category-bar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-bar.component.html',
  styleUrl: './category-bar.component.scss',
})
export class UiCategoryBarComponent implements OnInit {
  name = input.required<string>();
  value = input.required<number>();
  percentage = input.required<number>();
  color = input.required<string>();
  animationDelay = input<number>(0);

  animatedWidth = signal(0);

  ngOnInit(): void {
    setTimeout(() => {
      this.animatedWidth.set(this.percentage());
    }, 50);
  }

  formattedValue(): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(this.value());
  }
}
