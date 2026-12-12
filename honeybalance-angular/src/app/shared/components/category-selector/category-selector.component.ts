import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

export const categories = [
  { name: 'Alimentos', icon: 'ShoppingCart' },
  { name: 'Vivienda', icon: 'Home' },
  { name: 'Transporte', icon: 'Car' },
  { name: 'Restaurantes', icon: 'Utensils' },
  { name: 'Salud', icon: 'Heart' },
  { name: 'Entretenimiento', icon: 'Tv' },
  { name: 'Ropa', icon: 'Shirt' },
  { name: 'Educación', icon: 'GraduationCap' },
  { name: 'Viajes', icon: 'Plane' },
  { name: 'Regalos', icon: 'Gift' },
  { name: 'Cafetería', icon: 'Coffee' },
  { name: 'Servicios', icon: 'Zap' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-category-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid grid-cols-3 sm:grid-cols-4 gap-3">
      @for (cat of categories; track cat.name) {
        <button type="button"
          (click)="onChange.emit(cat.name)"
          class="p-3 rounded-xl border transition-all duration-200 flex flex-col items-center gap-2"
          [class.bgHoney]="value() === cat.name"
          [class.bgDefault]="value() !== cat.name"
        >
          <span class="icon" [class.textHoney]="value() === cat.name" [class.textGray]="value() !== cat.name">{{cat.icon}}</span>
          <span class="text-xs" [class.textHoney]="value() === cat.name" [class.textGray]="value() !== cat.name">{{cat.name}}</span>
        </button>
      }
    </div>
  `,
  styles: [
    `.bgHoney{ background-color: rgba(255,216,169,0.2); border-color: rgba(255,216,169,0.5); box-shadow: 0 4px 12px rgba(255,216,169,0.2) }
     .bgDefault{ background-color: rgba(255,255,255,0.02); border-color: rgba(255,255,255,0.05) }
     .textHoney{ color: #FFD8A9 }
     .textGray{ color: #9CA3AF }
    `,
  ],
})
export class CategorySelectorComponent {
  value = input<string>('');
  onChange = output<string>();
  protected readonly categories = categories;
}
