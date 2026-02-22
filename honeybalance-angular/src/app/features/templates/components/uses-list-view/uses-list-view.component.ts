import {
  Component,
  input,
  output,
  signal,
  computed,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';

@Component({
  selector: 'app-uses-list-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './uses-list-view.component.html',
  styleUrl: './uses-list-view.component.scss',
})
export class UsesListViewComponent implements OnInit, OnDestroy {
  template = input.required<CustomTemplate>();
  filteredUses = input<CustomTemplateUse[]>([]);

  onView = output<number>();
  onEdit = output<number>();
  onDelete = output<number>();

  openMenuId = signal<number | null>(null);
  private timerTick = signal(0);
  private intervalId: any;
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.intervalId = setInterval(() => {
      this.timerTick.update((v) => v + 1);
      this.cdr.markForCheck();
    }, 60000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) clearInterval(this.intervalId);
  }

  toggleMenu(id: number, event: Event): void {
    event.stopPropagation();
    this.openMenuId.update((v) => (v === id ? null : id));
  }

  closeMenu(): void {
    this.openMenuId.set(null);
  }

  editUse(id: number): void {
    this.closeMenu();
    this.onEdit.emit(id);
  }

  deleteUse(id: number): void {
    this.closeMenu();
    this.onDelete.emit(id);
  }

  getUseName(use: CustomTemplateUse): string {
    return use.data['Nombre'] || 'Sin nombre';
  }

  getUseType(use: CustomTemplateUse): string {
    return use.data['Tipo'] || '';
  }

  getRelativeTime(dateString: string): string {
    // Access timerTick to create reactive dependency
    void this.timerTick();
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) return 'Ahora mismo';
    if (diffMin <= 10) return `Hace ${diffMin} ${diffMin === 1 ? 'minuto' : 'minutos'}`;

    // Same day but more than 10 min: show exact time
    const nowDate = now.toDateString();
    const useDate = date.toDateString();
    if (nowDate === useDate) {
      return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    }

    // Yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (yesterday.toDateString() === useDate) return 'Ayer';

    // Older: "28 ene 2026"
    const months = [
      'ene', 'feb', 'mar', 'abr', 'may', 'jun',
      'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
    ];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }
}
