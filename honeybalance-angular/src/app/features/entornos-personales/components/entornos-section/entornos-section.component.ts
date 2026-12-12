import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { fadeSlide } from '../../animations/entornos-animations';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-entornos-section',
  standalone: true,
  templateUrl: './entornos-section.component.html',
  styleUrl: './entornos-section.component.scss',
  animations: [fadeSlide],
})
export class EntornosSectionComponent {
  titulo = input.required<string>();
  subtitulo = input<string>();
}
