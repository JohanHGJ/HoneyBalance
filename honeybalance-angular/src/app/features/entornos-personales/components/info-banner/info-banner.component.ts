import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HbIconComponent } from '../../../../shared/components/icon/hb-icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-info-banner',
  standalone: true,
  host: { '[class.plegable]': '!!titulo()' },
  imports: [NgTemplateOutlet, HbIconComponent],
  templateUrl: './info-banner.component.html',
  styleUrl: './info-banner.component.scss',
})
export class InfoBannerComponent {
  /** Con título, el contenido queda plegado tras una línea que lo despliega; sin título se muestra siempre. */
  titulo = input<string>('');
  icono = input<string>('info');
}
