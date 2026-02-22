import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import { TemplatesStoreService } from '../../core/services/templates-store.service';
import { DashboardHeaderComponent } from '../../shared/components/dashboard-header/dashboard-header';
import { LayoutStateService } from '../../core/services/layout-state.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfiguracionesUsuarioService } from '../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../core/services/toast.service';
import {
  Template,
  CustomTemplate,
  CustomTemplateUse,
  CustomField,
  TEMPLATE_CATEGORIES,
} from '../../core/models/template.models';
import { UseCustomTemplateModalComponent } from '../../layout/modals/templates/use-custom-template-modal/use-custom-template-modal.component';
import { ViewAllUsesModalComponent } from '../../layout/modals/templates/view-all-uses-modal/view-all-uses-modal.component';
import { EditCustomTemplateModalComponent } from '../../layout/modals/templates/edit-custom-template-modal/edit-custom-template-modal.component';
import { DeleteCustomTemplateModalComponent } from '../../layout/modals/templates/delete-custom-template-modal/delete-custom-template-modal.component';
import { EditCustomTemplateUseModalComponent } from '../../layout/modals/templates/edit-custom-template-use-modal/edit-custom-template-use-modal.component';
import { ViewCustomTemplateUseModalComponent } from '../../layout/modals/templates/view-custom-template-use-modal/view-custom-template-use-modal.component';
import { ViewInitialTemplateModalComponent } from '../../layout/modals/templates/view-initial-template-modal/view-initial-template-modal.component';
import { ViewAllInitialTemplatesModalComponent } from '../../layout/modals/templates/view-all-initial-templates-modal/view-all-initial-templates-modal.component';
import { CreateCustomTemplateModalComponent } from '../../layout/modals/templates/create-custom-template-modal/create-custom-template-modal.component';
import { DeleteCustomTemplateUseModalComponent } from '../../layout/modals/templates/delete-custom-template-use-modal/delete-custom-template-use-modal.component';
import { ApplyChangesToUsesModalComponent } from '../../layout/modals/templates/apply-changes-to-uses-modal/apply-changes-to-uses-modal.component';
import { fadeInUp } from '../../shared/animations';
import { TemplateDetailViewComponent } from './components/template-detail-view/template-detail-view.component';
import { BalanceViewComponent } from './components/balance-view/balance-view.component';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [
    CommonModule,
    DashboardSidebarComponent,
    DashboardHeaderComponent,
    CreateCustomTemplateModalComponent,
    UseCustomTemplateModalComponent,
    ViewAllUsesModalComponent,
    EditCustomTemplateModalComponent,
    DeleteCustomTemplateModalComponent,
    EditCustomTemplateUseModalComponent,
    ViewCustomTemplateUseModalComponent,
    ViewInitialTemplateModalComponent,
    ViewAllInitialTemplatesModalComponent,
    DeleteCustomTemplateUseModalComponent,
    ApplyChangesToUsesModalComponent,
    TemplateDetailViewComponent,
    BalanceViewComponent,
  ],
  templateUrl: './templates.component.html',
  styleUrl: './templates.component.scss',
  animations: [fadeInUp],
})
export class TemplatesComponent implements OnInit {
  private store = inject(TemplatesStoreService);
  private authService = inject(AuthService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private layoutState = inject(LayoutStateService);

  user = signal<any>(null);
  userAvatar = signal<string | null>(null);
  sidebarCollapsed = this.layoutState.sidebarCollapsed;

  onPhotoChanged(photoData: string): void {
    this.userAvatar.set(photoData);
    this.configService.guardarAvatar(photoData);
    this.toast.success('Foto de perfil actualizada');
  }

  onLogout(): void {
    this.authService.logout();
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }
  // Sidebar items - Menú de navegación lateral
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    {
      id: 'transactions',
      label: 'Transacciones',
      icon: 'receipt',
      route: '/dashboard/transacciones',
    },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/metas' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  customTemplates = this.store.customTemplates;
  initialTemplates = this.store.initialTemplates;
  showCreate = signal<boolean>(false);

  // Filtros para Mis Plantillas
  searchQuery = signal<string>('');
  categoryFilter = signal<string>('todas');
  sortFilter = signal<string>('recent');
  tabFilter = signal<string>('all');

  // Categorías fijas para el dropdown de filtro
  allTemplateCategories = ['todas', ...TEMPLATE_CATEGORIES];

  // Computed: categorías únicas de las plantillas personalizadas
  uniqueCategories = computed(() => {
    const usedCats = new Set(this.customTemplates().map((t) => t.category).filter(Boolean));
    return this.allTemplateCategories.filter((c) => c === 'todas' || usedCats.has(c));
  });

  // Computed: plantillas filtradas por búsqueda, categoría y orden
  filteredTemplates = computed(() => {
    let list = this.customTemplates();
    const q = this.searchQuery().toLowerCase().trim();
    const cat = this.categoryFilter();
    const sort = this.sortFilter();
    const tab = this.tabFilter();

    if (q) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q),
      );
    }
    if (cat !== 'todas') {
      list = list.filter((t) => t.category === cat);
    }
    if (tab === 'favorites') {
      list = list.filter((t) => t.isFavorite);
    } else if (tab === 'normal') {
      list = list.filter((t) => !t.isFavorite);
    }

    if (sort === 'recent') {
      list = [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    } else if (sort === 'oldest') {
      list = [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    } else if (sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'mostUsed') {
      list = [...list].sort((a, b) => (b.usageCount ?? 0) - (a.usageCount ?? 0));
    }

    return list;
  });

  // Computed: solo favoritas
  favoriteTemplates = computed(() =>
    this.filteredTemplates().filter((t) => t.isFavorite),
  );

  // Computed: solo normales (no favoritas)
  normalTemplates = computed(() =>
    this.filteredTemplates().filter((t) => !t.isFavorite),
  );

  // Conteos totales (sin aplicar filtros de búsqueda/categoría)
  totalFavorites = computed(() => this.customTemplates().filter((t) => t.isFavorite).length);
  totalNormals = computed(() => this.customTemplates().filter((t) => !t.isFavorite).length);

  // Vista de detalle del botón "Usar"
  detailTemplate = signal<CustomTemplate | null>(null);
  showBalance = signal<boolean>(false);

  // Reactive version: reads fresh data from the store whenever store changes
  reactiveDetailTemplate = computed(() => {
    const dt = this.detailTemplate();
    if (!dt) return null;
    return this.customTemplates().find((t) => t.id === dt.id) ?? dt;
  });
  showUse = signal<boolean>(false);
  showAllUses = signal<boolean>(false);
  showEdit = signal<boolean>(false);
  showDelete = signal<boolean>(false);
  showEditUse = signal<boolean>(false);
  showViewUse = signal<boolean>(false);
  showDeleteUse = signal<boolean>(false);
  showViewInitial = signal<boolean>(false);
  showAllInitial = signal<boolean>(false);
  selectedTemplate = signal<CustomTemplate | null>(null);
  selectedUseId = signal<number | null>(null);
  selectedInitial = signal<Template | null>(null);
  initialMenuOpenId = signal<number | null>(null);
  editedFromAllUsesModal = signal<boolean>(false);
  viewedFromAllUsesModal = signal<boolean>(false);
  viewedInitialFromAllModal = signal<boolean>(false);
  showApplyChanges = signal<boolean>(false);
  pendingTemplateChanges = signal<{
    id: number;
    changes: { name: string; description: string; color: string; fields: CustomField[] };
  } | null>(null);

  // Computed para agrupar plantillas por letra inicial
  groupedTemplates = () => {
    const templates = this.customTemplates();
    const grouped = new Map<string, CustomTemplate[]>();

    templates.forEach((template) => {
      const firstLetter = template.name.charAt(0).toLowerCase();
      if (!grouped.has(firstLetter)) {
        grouped.set(firstLetter, []);
      }
      grouped.get(firstLetter)!.push(template);
    });

    // Convertir a array y ordenar por letra
    return Array.from(grouped.entries())
      .map(([letter, templates]) => ({
        letter,
        templates: templates.sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.letter.localeCompare(b.letter));
  };

  ngOnInit(): void {
    // Obtener información del usuario
    this.authService.getUser().subscribe((userData) => {
      if (userData) {
        this.user.set(userData);
      }
    });

    // Cargar avatar del usuario
    const savedAvatar = this.configService.obtenerAvatar();
    if (savedAvatar) {
      this.userAvatar.set(savedAvatar);
    }

    // Inicializar plantillas iniciales
    const initial: Template[] = [
      {
        id: 1,
        title: 'Citas médicas',
        category: 'Salud',
        amount: 0,
        icon: 'Heart',
        description: 'Registro de consultas y procedimientos médicos',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto'],
          },
          { id: '4', name: 'Doctor', type: 'text', required: false },
          { id: '5', name: 'Descripción de la cita', type: 'text', required: false },
          { id: '6', name: 'Costo', type: 'number', required: false },
          { id: '7', name: 'Fecha', type: 'date', required: false },
        ],
      },
      {
        id: 2,
        title: 'Suscripciones digitales',
        category: 'Entretenimiento',
        amount: 0,
        icon: 'Tv',
        description: 'Control de servicios de streaming y apps',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto'],
          },
          { id: '4', name: 'Servicio', type: 'text', required: false },
          { id: '5', name: 'Costo mensual', type: 'number', required: false },
          { id: '6', name: 'Fecha de renovación', type: 'date', required: false },
          { id: '7', name: 'Método de pago', type: 'text', required: false },
        ],
      },
      {
        id: 3,
        title: 'Compras o Consumo',
        category: 'Finanzas',
        amount: 0,
        icon: 'TrendingDown',
        description: 'Control detallado de gastos por categoría',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto'],
          },
          { id: '4', name: 'Hogar', type: 'number', required: false },
          { id: '5', name: 'Transporte', type: 'number', required: false },
          { id: '6', name: 'Comida', type: 'number', required: false },
          { id: '7', name: 'Servicios', type: 'text', required: false },
          { id: '8', name: 'Ropa', type: 'text', required: false },
          { id: '9', name: 'Gastos personales', type: 'text', required: false },
        ],
      },
      {
        id: 4,
        title: 'Movimientos',
        category: 'Finanzas',
        amount: 0,
        icon: 'TrendingUp',
        description: 'Registro de ingresos y fuentes de dinero',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto'],
          },
          {
            id: '4',
            name: 'Método de pago',
            type: 'options',
            required: false,
            defaultValue: ['Transferencia', 'Efectivo', 'Insumos'],
          },
          { id: '5', name: 'Tipo de ingreso', type: 'text', required: false },
          { id: '6', name: 'Cantidad', type: 'number', required: false },
          { id: '7', name: 'Descripción', type: 'text', required: false },
        ],
      },
      {
        id: 5,
        title: 'Inversiones',
        category: 'Finanzas',
        amount: 0,
        icon: 'DollarSign',
        description: 'Seguimiento de inversiones y proyectos',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto', 'Carro', 'Casa', 'Viaje'],
          },
          { id: '4', name: 'Destinación', type: 'text', required: false },
          { id: '5', name: 'Fecha de inicio', type: 'date', required: false },
          { id: '6', name: 'Fecha final', type: 'date', required: false },
          { id: '7', name: 'Valor', type: 'number', required: false },
        ],
      },
      {
        id: 6,
        title: 'Pagos recurrentes',
        category: 'Finanzas',
        amount: 0,
        icon: 'Calendar',
        description: 'Gestión de pagos y servicios recurrentes',
        fields: [
          { id: '1', name: 'Nombre', type: 'text', required: true },
          { id: '2', name: 'Categoría', type: 'category', required: true },
          {
            id: '3',
            name: 'Tipo',
            type: 'options',
            required: true,
            defaultValue: ['Ingreso', 'Gasto'],
          },
          {
            id: '4',
            name: 'Nombre del servicio',
            type: 'options',
            required: false,
            defaultValue: ['Servicios', 'Internet', 'Arriendo', 'Comida'],
          },
          { id: '5', name: 'Fecha de pago', type: 'date', required: false },
          { id: '6', name: 'Monto', type: 'number', required: false },
          {
            id: '7',
            name: 'Frecuencia de pago',
            type: 'options',
            required: false,
            defaultValue: ['Diario', 'Semanal', 'Mensual', 'Anual'],
          },
          {
            id: '8',
            name: 'Método de pago',
            type: 'options',
            required: false,
            defaultValue: ['Transferencia', 'Efectivo', 'Insumos'],
          },
          {
            id: '9',
            name: 'Estado',
            type: 'options',
            required: false,
            defaultValue: ['Pagado', 'Pendiente'],
          },
        ],
      },
    ];
    this.store.initInitial(initial);
  }

  onSidebarToggle(v: boolean) {
    this.layoutState.toggle(v);
  }

  onThemeClick(): void {}
  onLanguageClick(): void {}
  onNotificationsClick(): void {}
  onUserClick(): void {}

  toggleFavorite(template: CustomTemplate): void {
    this.store.toggleFavorite(template.id);
  }

  duplicateTemplate(template: CustomTemplate): void {
    this.store.duplicateTemplate(template.id);
  }

  handleUseTemplate(template: CustomTemplate): void {
    this.store.incrementUsageCount(template.id);
    // Leer el template actualizado del store para tener el usageCount correcto
    const updated = this.customTemplates().find((t) => t.id === template.id) ?? template;
    this.detailTemplate.set(updated);
  }

  handleBackToTemplates(): void {
    this.detailTemplate.set(null);
    this.showBalance.set(false);
  }

  timeAgo(dateString: string): string {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Hace 1d';
    if (diffDays < 30) return `Hace ${diffDays}d`;
    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths === 1) return 'Hace 1 mes';
    if (diffMonths < 12) return `Hace ${diffMonths} meses`;
    const diffYears = Math.floor(diffMonths / 12);
    return diffYears === 1 ? 'Hace 1 año' : `Hace ${diffYears} años`;
  }

  openCreate() {
    this.showCreate.set(true);
  }
  closeCreate() {
    this.showCreate.set(false);
  }
  handleCreate(payload: Omit<Template, 'id'> | any) {
    // payload ya coincide con Omit<CustomTemplate, 'id' | 'uses'> en el modal
    this.store.createCustomTemplate(payload);
    this.showCreate.set(false);
  }

  openUse(t: CustomTemplate) {
    this.selectedTemplate.set(t);
    this.showUse.set(true);
  }
  closeUse() {
    this.showUse.set(false);
    this.selectedTemplate.set(null);
  }
  handleSubmitUse(data: Record<string, any>) {
    const t = this.selectedTemplate();
    if (!t) return;
    this.store.addUse(t.id, data);
    this.closeUse();
  }

  openAllUses(t: CustomTemplate) {
    this.selectedTemplate.set(t);
    this.showAllUses.set(true);
  }
  closeAllUses() {
    this.showAllUses.set(false);
    this.selectedTemplate.set(null);
  }

  openEdit(t: CustomTemplate) {
    this.selectedTemplate.set(t);
    this.showEdit.set(true);
  }
  closeEdit() {
    this.showEdit.set(false);
    this.selectedTemplate.set(null);
  }
  submitEdit(payload: { name: string; description: string; color: string; fields: CustomField[] }) {
    const t = this.selectedTemplate();
    if (!t) return;

    console.log('submitEdit received payload:', payload);
    console.log('Payload fields:', payload.fields);

    // Guardar los cambios pendientes y el template
    this.pendingTemplateChanges.set({ id: t.id, changes: payload });

    console.log('Pending changes set:', this.pendingTemplateChanges());

    // Si hay usos, mostrar modal para seleccionar a cuáles aplicar
    if (t.uses && t.uses.length > 0) {
      // Actualizar el template seleccionado con los datos más recientes antes de mostrar la modal
      const currentTemplate = this.customTemplates().find((template) => template.id === t.id);
      if (currentTemplate) {
        this.selectedTemplate.set(currentTemplate);
      }
      this.showEdit.set(false);
      this.showApplyChanges.set(true);
    } else {
      // Si no hay usos, aplicar directamente
      this.store.updateCustomTemplate(t.id, payload);
      this.closeEdit();
    }
  }

  updateMetadata(payload: { name: string; description: string; color: string }) {
    const t = this.selectedTemplate();
    if (!t) return;

    // Actualizar solo metadatos sin mostrar modal de selección
    // Mantener los campos existentes
    this.store.updateCustomTemplate(t.id, {
      name: payload.name,
      description: payload.description,
      color: payload.color,
      fields: t.fields,
    });

    this.closeEdit();
  }

  openDelete(t: CustomTemplate) {
    this.selectedTemplate.set(t);
    this.showDelete.set(true);
  }
  closeDelete() {
    this.showDelete.set(false);
    this.selectedTemplate.set(null);
  }
  confirmDelete() {
    const t = this.selectedTemplate();
    if (!t) return;
    this.store.deleteCustomTemplate(t.id);
    this.closeDelete();
  }

  // Editar/Eliminar uso
  onEditUseFromList(use: any) {
    this.selectedUseId.set(use.id);
    this.editedFromAllUsesModal.set(true); // Marcar que viene de la modal "Ver todas las entradas"
    this.showAllUses.set(false); // Cerrar modal de "Ver todas las entradas"
    this.showEditUse.set(true);
  }
  onViewUseFromList(use: any) {
    this.selectedUseId.set(use.id);
    this.viewedFromAllUsesModal.set(true); // Marcar que viene de la modal "Ver todas las entradas"
    this.showAllUses.set(false); // Cerrar modal de "Ver todas las entradas"
    this.showViewUse.set(true);
  }
  onDeleteUseFromList(use: any) {
    const t = this.selectedTemplate();
    if (!t) return;
    this.store.deleteUse(t.id, use.id);

    // Actualizar selectedTemplate con los datos más recientes del store
    const updatedTemplate = this.customTemplates().find((template) => template.id === t.id);
    if (updatedTemplate) {
      this.selectedTemplate.set(updatedTemplate);
    }
  }
  closeEditUse() {
    this.showEditUse.set(false);
    this.selectedUseId.set(null);
    // Volver a abrir la modal de "Ver todas las entradas" solo si fue abierta desde allí
    if (this.editedFromAllUsesModal()) {
      this.showAllUses.set(true);
    }
    this.editedFromAllUsesModal.set(false);
  }
  submitEditUse(data: Record<string, any>) {
    const t = this.selectedTemplate();
    const useId = this.selectedUseId();
    if (!t || useId == null) return;
    this.store.editUse(t.id, useId, data);

    // Actualizar selectedTemplate con los datos más recientes del store
    const updatedTemplate = this.customTemplates().find((template) => template.id === t.id);
    if (updatedTemplate) {
      this.selectedTemplate.set(updatedTemplate);
    }

    this.showEditUse.set(false);
    this.selectedUseId.set(null);
    // Volver a abrir la modal de "Ver todas las entradas" solo si fue abierta desde allí
    if (this.editedFromAllUsesModal()) {
      this.showAllUses.set(true);
    }
    this.editedFromAllUsesModal.set(false);
  }

  getSelectedUse() {
    const t = this.selectedTemplate();
    const id = this.selectedUseId();
    if (!t || id == null) return null;
    return (t.uses || []).find((u) => u.id === id) || null;
  }

  onUseInitial(t: Template) {
    const newTemplateId = this.store.useInitialTemplate(t);
    // Cerrar modales si están abiertos
    this.showAllInitial.set(false);
    this.showViewInitial.set(false);
    // Hacer scroll hacia la plantilla creada con un pequeño delay para asegurar que el DOM se actualice
    setTimeout(() => {
      const element = document.getElementById(`template-${newTemplateId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }
  openViewInitial(t: Template) {
    this.selectedInitial.set(t);
    this.viewedInitialFromAllModal.set(false); // Marcar que NO viene del modal "Ver todas"
    this.showViewInitial.set(true);
  }
  closeViewInitial() {
    this.showViewInitial.set(false);
    this.selectedInitial.set(null);
    // Volver a abrir el modal "Ver todas" solo si fue abierto desde allí
    if (this.viewedInitialFromAllModal()) {
      this.showAllInitial.set(true);
    }
    this.viewedInitialFromAllModal.set(false);
  }

  toggleInitialMenu(t: Template) {
    this.initialMenuOpenId.set(this.initialMenuOpenId() === t.id ? null : t.id);
  }
  closeInitialMenu() {
    this.initialMenuOpenId.set(null);
  }

  // Funciones para manejar usos individuales
  openViewUse(template: CustomTemplate, use: CustomTemplateUse) {
    this.selectedTemplate.set(template);
    this.selectedUseId.set(use.id);
    this.viewedFromAllUsesModal.set(false); // Marcar que NO viene de la modal "Ver todas las entradas"
    this.showViewUse.set(true);
  }

  closeViewUse() {
    this.showViewUse.set(false);
    this.selectedUseId.set(null);
    // Volver a abrir la modal de "Ver todas las entradas" solo si fue abierta desde allí
    if (this.viewedFromAllUsesModal()) {
      this.showAllUses.set(true);
    }
    this.viewedFromAllUsesModal.set(false);
  }

  openEditUse(template: CustomTemplate, use: CustomTemplateUse) {
    this.selectedTemplate.set(template);
    this.selectedUseId.set(use.id);
    this.editedFromAllUsesModal.set(false); // Marcar que NO viene de la modal "Ver todas las entradas"
    this.showEditUse.set(true);
  }

  deleteUse(template: CustomTemplate, use: CustomTemplateUse) {
    this.selectedTemplate.set(template);
    this.selectedUseId.set(use.id);
    this.showDeleteUse.set(true);
  }

  closeDeleteUse() {
    this.showDeleteUse.set(false);
    this.selectedUseId.set(null);
  }

  confirmDeleteUse() {
    const t = this.selectedTemplate();
    const useId = this.selectedUseId();
    if (!t || useId == null) return;
    this.store.deleteUse(t.id, useId);
    this.showDeleteUse.set(false);
    this.selectedUseId.set(null);
  }

  closeApplyChanges(): void {
    this.showApplyChanges.set(false);
    this.pendingTemplateChanges.set(null);
    this.closeEdit();
  }

  applyChangesToUses(selectedUseIds: number[]): void {
    const pending = this.pendingTemplateChanges();
    if (!pending) return;

    console.log('Applying changes - Selected use IDs:', selectedUseIds);

    // CASO 1: Si no hay usos seleccionados (continuar sin aplicar)
    // Solo actualizar los metadatos de la plantilla (nombre, descripción, color)
    // Los campos se actualizan en la plantilla pero NO en los usos existentes
    if (selectedUseIds.length === 0) {
      console.log('No uses selected - preserving existing uses structure');

      // IMPORTANTE: Antes de actualizar, asegurar que todos los usos tengan guardados sus campos originales
      const oldTemplate = this.customTemplates().find((t) => t.id === pending.id);
      if (oldTemplate) {
        this.store.preserveUsesFieldsBeforeTemplateUpdate(pending.id, oldTemplate.fields);
      }

      // Actualizar la plantilla (los nuevos campos solo afectarán a futuros usos)
      this.store.updateCustomTemplate(pending.id, {
        name: pending.changes.name,
        description: pending.changes.description,
        color: pending.changes.color,
        fields: pending.changes.fields,
      });

      this.closeApplyChanges();
      return;
    }

    // CASO 2: Si hay usos seleccionados, aplicar cambios a la plantilla Y a esos usos específicos

    // IMPORTANTE: Capturar los campos antiguos y la plantilla ANTES de actualizar
    const oldTemplate = this.customTemplates().find((t) => t.id === pending.id);
    const oldFields = oldTemplate?.fields || [];
    const allUseIds = oldTemplate?.uses.map((u) => u.id) || [];
    const nonSelectedUseIds = allUseIds.filter((id) => !selectedUseIds.includes(id));

    console.log('Old fields before update:', oldFields);
    console.log('New fields to apply:', pending.changes.fields);
    console.log(
      'Selected uses:',
      selectedUseIds.length,
      'Non-selected uses:',
      nonSelectedUseIds.length,
    );

    // Preservar campos originales en usos NO seleccionados
    if (nonSelectedUseIds.length > 0) {
      console.log('Preserving fields for non-selected uses');
      this.store.preserveUsesFieldsBeforeTemplateUpdate(pending.id, oldFields, nonSelectedUseIds);
    }

    // Aplicar cambios de campos solo a los usos seleccionados
    if (pending.changes.fields && selectedUseIds.length > 0) {
      console.log('Applying field changes to selected uses');
      this.store.applyFieldChangesToUsesWithOldFields(
        pending.id,
        selectedUseIds,
        oldFields,
        pending.changes.fields,
      );
    }

    // Ahora actualizar la plantilla con los nuevos campos
    this.store.updateCustomTemplate(pending.id, pending.changes);

    // Esperar a que Angular actualice los signals
    setTimeout(() => {
      // Actualizar la referencia del template seleccionado con los datos más recientes
      const updatedTemplate = this.customTemplates().find((t) => t.id === pending.id);
      if (updatedTemplate) {
        this.selectedTemplate.set(updatedTemplate);
      }

      this.closeApplyChanges();
    }, 0);
  }

  getVisibleUses(template: CustomTemplate): CustomTemplateUse[] {
    // Ordenar por fecha de creación descendente (más reciente primero) y tomar los primeros 4
    return [...template.uses]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  openAllInitialTemplates(): void {
    this.showAllInitial.set(true);
  }

  closeAllInitialTemplates(): void {
    this.showAllInitial.set(false);
  }

  onViewInitialFromList(template: Template): void {
    this.selectedInitial.set(template);
    this.viewedInitialFromAllModal.set(true); // Marcar que viene del modal "Ver todas"
    this.showAllInitial.set(false);
    this.showViewInitial.set(true);
  }

  createQuick(): void {
    this.store.createCustomTemplate({
      name: 'Nueva plantilla',
      color: '#FFD8A9',
      description: '',
      fields: [
        { id: 'default-name', name: 'Nombre', type: 'text', required: true },
        { id: 'default-category', name: 'Categoría', type: 'category', required: true },
      ],
    });
  }
}
/*
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TemplatesService } from '../../core/services/templates.service';
import { AuthService } from '../../core/services/auth.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { Template, TEMPLATE_CATEGORIES } from '../../core/models/template.models';
import { CreateTemplateModalComponent } from '../../layout/modals/templates/create-template-modal/create-template-modal.component';
import { EditTemplateModalComponent } from '../../layout/modals/templates/edit-template-modal/edit-template-modal.component';
import { DeleteTemplateModalComponent } from '../../layout/modals/templates/delete-template-modal/delete-template-modal.component';
import { DashboardSidebarComponent, SidebarItem } from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule, LogoComponent, MatDialogModule, DashboardSidebarComponent],
  templateUrl: './templates.component.html',
  styleUrl: './templates.component.scss',
})
export class TemplatesComponent implements OnInit {
  private templatesService = inject(TemplatesService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  // Signals del servicio
  templates = this.templatesService.templates;
  loading = this.templatesService.loading;
  isEmpty = this.templatesService.isEmpty;

  // Usuario actual
  user = signal<any>(null);

  // Sidebar
  sidebarCollapsed = signal<boolean>(false);
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Dashboard', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
  searchTerm = signal<string>('');
  // Categorías disponibles


  }


  }
    const dialogRef = this.dialog.open(CreateTemplateModalComponent, {
      restoreFocus: false,
    dialogRef.afterClosed().subscribe((result) => {
      maxWidth: '500px',

      maxWidth: '480px',

  goHome(): void {


      style: 'currency',
    }).format(amount);
    switch (categoria) {
        return 'book';
// Componente de Plantillas eliminado. Archivo mantenido intencionalmente vacío.
  }
*/
