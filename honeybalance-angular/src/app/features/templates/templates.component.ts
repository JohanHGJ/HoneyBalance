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

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule, LogoComponent, MatDialogModule],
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

  // Para búsqueda y filtros
  searchTerm = signal<string>('');
  selectedCategory = signal<string>('all');

  // Categorías disponibles
  categories = TEMPLATE_CATEGORIES;

  ngOnInit(): void {
    // Obtener usuario actual
    this.authService.currentUser$.subscribe((user) => {
      this.user.set(user);
    });

    // Cargar plantillas
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.templatesService.getTemplates().subscribe();
  }

  // Filtrar plantillas por búsqueda y categoría
  get filteredTemplates(): Template[] {
    let filtered = this.templates();

    // Filtrar por término de búsqueda
    if (this.searchTerm()) {
      const term = this.searchTerm().toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.nombre.toLowerCase().includes(term) ||
          t.descripcion?.toLowerCase().includes(term)
      );
    }

    // Filtrar por categoría
    if (this.selectedCategory() !== 'all') {
      filtered = filtered.filter((t) => t.categoria === this.selectedCategory());
    }

    return filtered;
  }

  // Obtener info de categoría
  getCategoryInfo(categoria: string) {
    return this.categories.find((c) => c.value === categoria) || this.categories[0];
  }

  // Abrir modal para crear plantilla
  openCreateModal(): void {
    const dialogRef = this.dialog.open(CreateTemplateModalComponent, {
      width: '600px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog',
      disableClose: false,
      autoFocus: true,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTemplates(); // Recargar plantillas
      }
    });
  }

  // Abrir modal para editar plantilla
  openEditModal(template: Template): void {
    const dialogRef = this.dialog.open(EditTemplateModalComponent, {
      width: '600px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog',
      disableClose: false,
      autoFocus: true,
      data: template,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTemplates();
      }
    });
  }

  // Abrir modal para eliminar plantilla
  openDeleteModal(template: Template): void {
    const dialogRef = this.dialog.open(DeleteTemplateModalComponent, {
      width: '500px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog',
      disableClose: false,
      autoFocus: true,
      data: template,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTemplates();
      }
    });
  }

  // Navegación
  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  // Formatear moneda
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}
