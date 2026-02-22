import { Component, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';

type TabType = 'all' | 'ingresos' | 'gastos';

@Component({
  selector: 'app-uses-tab-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './uses-tab-view.component.html',
  styleUrl: './uses-tab-view.component.scss',
})
export class UsesTabViewComponent {
  template = input.required<CustomTemplate>();
  filteredUses = input<CustomTemplateUse[]>([]);

  onView = output<number>();
  onEdit = output<number>();
  onDelete = output<number>();

  activeTab = signal<TabType>('all');

  visibleUses = computed(() => {
    const tab = this.activeTab();
    const uses = this.filteredUses();
    if (tab === 'ingresos') return uses.filter((u) => u.data['Tipo'] === 'Ingreso');
    if (tab === 'gastos') return uses.filter((u) => u.data['Tipo'] === 'Gasto');
    return uses;
  });

  ingresoCount = computed(
    () => this.filteredUses().filter((u) => u.data['Tipo'] === 'Ingreso').length,
  );
  gastoCount = computed(
    () => this.filteredUses().filter((u) => u.data['Tipo'] === 'Gasto').length,
  );

  getUseName(use: CustomTemplateUse): string {
    return use.data['Nombre'] || 'Sin nombre';
  }

  getUseType(use: CustomTemplateUse): string {
    return use.data['Tipo'] || '';
  }

  formatDate(dateString: string): string {
    const d = new Date(dateString);
    const months = [
      'ene', 'feb', 'mar', 'abr', 'may', 'jun',
      'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  getColorBg(color: string, alpha: string): string {
    return color + alpha;
  }
}
