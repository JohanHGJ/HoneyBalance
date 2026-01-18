import { Component, EventEmitter, Output, signal } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type FieldType = 'texto' | 'número' | 'fecha' | 'opciones';
type NewField = { id: number; nombre: string; tipo: FieldType; obligatorio: boolean; opciones?: string };

@Component({
  selector: 'app-create-template-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [animate('400ms ease-in-out')]),
    ]),
  ],
  templateUrl: './create-template-modal.component.html',
  styleUrl: './create-template-modal.component.scss',
})
export class CreateTemplateModalComponent {
  @Output() close = new EventEmitter<void>();
  @Output() create = new EventEmitter<{ nombre: string; categoria: string; descripcion?: string; campos: { id: string; label: string; type: 'text' | 'number' | 'date'; value?: any }[] }>();

  visible = true;
  closing = signal(false);

  // Campos obligatorios (no se pueden eliminar)
  nombrePlantilla = '';
  descripcion = '';
  colorSeleccionado = '#FFD8A9';

  campoNombre = 'Nombre';
  campoCategoria = 'Categoría';
  campoTipo = 'Tipo';

  tipoDato: FieldType = 'texto';

  colores: string[] = ['#FFD8A9', '#9FE8C9', '#A6E2FF', '#D7B3FF', '#F9C27A'];

  campos: NewField[] = [];
  seq = 1;

  agregarCampo(): void {
    this.campos.push({ id: this.seq++, nombre: '', tipo: 'texto', obligatorio: false, opciones: '' });
  }

  eliminarCampo(id: number): void {
    this.campos = this.campos.filter(c => c.id !== id);
  }

  closeModal(): void {
    this.closing.set(true);
    setTimeout(() => this.close.emit(), 400);
  }

  onCancel(): void { this.closeModal(); }
  onCreate(): void {
    const campos = this.campos.map((c, idx) => {
      const typeMap: Record<FieldType, 'text'|'number'|'date'> = { texto: 'text', número: 'number', fecha: 'date', opciones: 'text' };
      return {
        id: String(idx + 1),
        label: c.nombre || `Campo ${idx + 1}`,
        type: typeMap[c.tipo],
        value: c.tipo === 'opciones' ? (c.opciones || '') : undefined,
      };
    });
    this.create.emit({
      nombre: this.nombrePlantilla || 'Plantilla sin nombre',
      categoria: 'Personalizada',
      descripcion: this.descripcion || '',
      campos,
    });
  }
}
// Modal de creación de plantilla eliminado
