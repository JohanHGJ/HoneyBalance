import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomTemplate, CustomTemplateUse } from '../../../../core/models/template.models';
import { TemplatesStoreService } from '../../../../core/services/templates-store.service';
import { UseCustomTemplateModalComponent } from '../../../../layout/modals/templates/use-custom-template-modal/use-custom-template-modal.component';
import { EditCustomTemplateUseModalComponent } from '../../../../layout/modals/templates/edit-custom-template-use-modal/edit-custom-template-use-modal.component';
import { ViewCustomTemplateUseModalComponent } from '../../../../layout/modals/templates/view-custom-template-use-modal/view-custom-template-use-modal.component';
import { DeleteCustomTemplateUseModalComponent } from '../../../../layout/modals/templates/delete-custom-template-use-modal/delete-custom-template-use-modal.component';
import { UsesTabViewComponent } from '../uses-tab-view/uses-tab-view.component';
import { UsesListViewComponent } from '../uses-list-view/uses-list-view.component';

type ViewType = 'tabs' | 'list';

@Component({
  selector: 'app-template-detail-view',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UseCustomTemplateModalComponent,
    EditCustomTemplateUseModalComponent,
    ViewCustomTemplateUseModalComponent,
    DeleteCustomTemplateUseModalComponent,
    UsesTabViewComponent,
    UsesListViewComponent,
  ],
  templateUrl: './template-detail-view.component.html',
  styleUrl: './template-detail-view.component.scss',
})
export class TemplateDetailViewComponent {
  private store = inject(TemplatesStoreService);

  template = input.required<CustomTemplate>();
  onBack = output<void>();
  onViewBalance = output<void>();

  // UI state
  viewType = signal<ViewType>('tabs');
  searchQuery = signal<string>('');
  isCreateModalOpen = signal<boolean>(false);
  selectedUseId = signal<number | null>(null);
  modalMode = signal<'view' | 'edit' | 'delete' | null>(null);

  // Stays reactive: always reads the freshest version from the store
  currentTemplate = computed(
    () =>
      this.store.customTemplates().find((t) => t.id === this.template().id) ?? this.template(),
  );

  ingresos = computed(() =>
    this.currentTemplate().uses.filter((u) => u.data['Tipo'] === 'Ingreso'),
  );

  gastos = computed(() =>
    this.currentTemplate().uses.filter((u) => u.data['Tipo'] === 'Gasto'),
  );

  filteredUses = computed(() => {
    const uses = this.currentTemplate().uses;
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return uses;
    return uses.filter(
      (use) =>
        (use.data['Nombre'] || '').toLowerCase().includes(q) ||
        (use.data['Tipo'] || '').toLowerCase().includes(q) ||
        use.createdAt.toLowerCase().includes(q) ||
        Object.entries(use.data).some(
          ([k, v]) =>
            k.toLowerCase().includes(q) || String(v).toLowerCase().includes(q),
        ),
    );
  });

  selectedUse = computed(() => {
    const id = this.selectedUseId();
    if (id === null) return null;
    return this.currentTemplate().uses.find((u) => u.id === id) ?? null;
  });

  isModalOpen = computed(
    () => this.isCreateModalOpen() || !!this.modalMode(),
  );

  // ── Modal actions ────────────────────────────────────────────
  openView(id: number): void {
    this.selectedUseId.set(id);
    this.modalMode.set('view');
  }

  openEdit(id: number): void {
    this.selectedUseId.set(id);
    this.modalMode.set('edit');
  }

  openDelete(id: number): void {
    this.selectedUseId.set(id);
    this.modalMode.set('delete');
  }

  closeModal(): void {
    this.selectedUseId.set(null);
    this.modalMode.set(null);
  }

  handleCreateUse(data: Record<string, any>): void {
    this.store.addUse(this.currentTemplate().id, data);
    this.isCreateModalOpen.set(false);
  }

  handleEditUse(data: Record<string, any>): void {
    const id = this.selectedUseId();
    if (id !== null) this.store.editUse(this.currentTemplate().id, id, data);
    this.closeModal();
  }

  handleDeleteUse(): void {
    const id = this.selectedUseId();
    if (id !== null) this.store.deleteUse(this.currentTemplate().id, id);
    this.closeModal();
  }

  // ── Helpers ───────────────────────────────────────────────────
  getSelectedUse(): CustomTemplateUse | null {
    return this.selectedUse();
  }

  getUsageText(count: number): string {
    if (count === 0) return 'Sin usos registrados';
    return `${count} registros totales`;
  }
}
