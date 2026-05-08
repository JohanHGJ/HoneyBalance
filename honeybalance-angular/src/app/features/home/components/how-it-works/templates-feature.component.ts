import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { InViewportDirective } from '../../../../shared/directives/in-viewport.directive';
import { RecordDetailModalComponent } from './record-detail-modal.component';
import { CreateRecordFormComponent } from './create-record-form.component';
import { TEMPLATES, RecordItem, TemplateData } from './templates.mock';

type FilterTab = 'todos' | 'ingresos' | 'gastos';
type ViewMode = 'list' | 'balance';

const containerEntry = trigger('containerEntry', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(20px)' }),
    animate('400ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

const viewSwitch = trigger('viewSwitch', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.98)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
  ]),
]);

const recordAnimation = trigger('recordAnimation', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateX(-15px)' }),
    animate('250ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
  ]),
  transition(':leave', [
    animate('200ms ease-in', style({ opacity: 0, transform: 'translateX(15px)' })),
  ]),
]);

const toastAnimation = trigger('toastAnimation', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(20px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [
    animate('300ms ease-in', style({ opacity: 0, transform: 'translateY(20px)' })),
  ]),
]);

@Component({
  selector: 'app-templates-feature',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InViewportDirective,
    RecordDetailModalComponent,
    CreateRecordFormComponent,
  ],
  animations: [containerEntry, viewSwitch, recordAnimation, toastAnimation],
  templateUrl: './templates-feature.component.html',
  styleUrls: ['./templates-feature.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplatesFeatureComponent implements OnDestroy {
  readonly templates = TEMPLATES;
  activeTemplate = 'nomina';
  viewMode: ViewMode = 'list';
  filterTab: FilterTab = 'todos';
  searchQuery = '';
  selectedRecord: RecordItem | null = null;
  showCreate = false;
  editNotice = false;

  template: TemplateData = TEMPLATES[0];
  currentRecords: RecordItem[] = [];
  filteredRecords: RecordItem[] = [];
  recentRecords: RecordItem[] = [];
  stats = {
    total: 0,
    income: 0,
    expense: 0,
  };

  recordsByTemplate: Record<string, RecordItem[]> = {};

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private cd: ChangeDetectorRef) {
    this.initRecords();
    this.recomputeDerivedState();
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  handleTemplateChange(id: string): void {
    this.activeTemplate = id;
    this.filterTab = 'todos';
    this.searchQuery = '';
    this.viewMode = 'list';
    this.recomputeDerivedState();
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
  }

  setFilterTab(tab: FilterTab): void {
    if (this.filterTab === tab) return;
    this.filterTab = tab;
    this.recomputeFilteredState();
  }

  setSearchQuery(value: string): void {
    if (this.searchQuery === value) return;
    this.searchQuery = value;
    this.recomputeFilteredState();
  }

  handleCreate(data: {
    name: string;
    type: 'income' | 'expense';
    amount: string;
    subtitle: string;
  }): void {
    const clean = data.amount.replace(/[+\-$\s]/g, '');
    const formatted = data.type === 'expense' ? `-$${clean}` : `$${clean}`;
    const newRecord: RecordItem = {
      id: Date.now(),
      name: data.name,
      subtitle: data.subtitle || 'Sin descripción',
      type: data.type,
      amount: formatted,
      details: {
        Nombre: data.name,
        Descripción: data.subtitle || 'Sin descripción',
        Tipo: data.type === 'income' ? 'Ingreso' : 'Gasto',
        Monto: formatted,
        Fecha: new Date().toLocaleDateString('es-CO'),
        Estado: 'Registrado',
        Categoría: 'General',
        Referencia: `REF-${Date.now().toString().slice(-6)}`,
      },
    };
    const prev = this.recordsByTemplate[this.activeTemplate] || [];
    this.recordsByTemplate[this.activeTemplate] = [newRecord, ...prev];
    this.showCreate = false;
    this.recomputeDerivedState();
  }

  handleDelete(id: number): void {
    this.recordsByTemplate[this.activeTemplate] = (
      this.recordsByTemplate[this.activeTemplate] || []
    ).filter((r) => r.id !== id);
    this.recomputeDerivedState();
  }

  handleReset(): void {
    const tpl = TEMPLATES.find((t) => t.id === this.activeTemplate);
    if (tpl) {
      this.recordsByTemplate[this.activeTemplate] = tpl.records.map((r) => ({ ...r }));
    }
    this.filterTab = 'todos';
    this.searchQuery = '';
    this.recomputeDerivedState();
  }

  handleEdit(): void {
    this.editNotice = true;
    this.cd.markForCheck();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.editNotice = false;
      this.cd.markForCheck();
    }, 2500);
  }

  setSelectedRecord(record: RecordItem | null): void {
    this.selectedRecord = record;
  }

  private initRecords(): void {
    this.recordsByTemplate = TEMPLATES.reduce(
      (acc, t) => ({
        ...acc,
        [t.id]: t.records.map((r) => ({ ...r })),
      }),
      {} as Record<string, RecordItem[]>,
    );
  }

  private recomputeDerivedState(): void {
    this.template =
      TEMPLATES.find((t) => t.id === this.activeTemplate) ??
      TEMPLATES[0];
    this.currentRecords = this.recordsByTemplate[this.activeTemplate] || [];
    this.stats = this.buildStats(this.currentRecords);
    this.recentRecords = this.currentRecords.slice(0, 4);
    this.recomputeFilteredState();
  }

  private recomputeFilteredState(): void {
    let result = this.currentRecords;
    if (this.filterTab === 'ingresos') result = result.filter((r) => r.type === 'income');
    if (this.filterTab === 'gastos') result = result.filter((r) => r.type === 'expense');
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(
        (r) => r.name.toLowerCase().includes(q) || r.subtitle.toLowerCase().includes(q),
      );
    }
    this.filteredRecords = result;
  }

  private buildStats(records: RecordItem[]) {
    return {
      total: records.length,
      income: records.filter((r) => r.type === 'income').length,
      expense: records.filter((r) => r.type === 'expense').length,
    };
  }
}
