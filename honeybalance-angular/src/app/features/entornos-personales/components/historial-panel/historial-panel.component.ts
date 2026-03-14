import { Component, computed, input, output, signal } from '@angular/core';
import { DatePipe, KeyValuePipe } from '@angular/common';
import { RegistroGuardado } from '../../models/registro-guardado.model';
import { ConfirmDeleteRegistroModalComponent } from '../confirm-delete-registro-modal/confirm-delete-registro-modal.component';
import { collapse, staggerFade } from '../../animations/entornos-animations';

@Component({
  selector: 'app-historial-panel',
  standalone: true,
  imports: [DatePipe, KeyValuePipe, ConfirmDeleteRegistroModalComponent],
  templateUrl: './historial-panel.component.html',
  styleUrl: './historial-panel.component.scss',
  animations: [collapse, staggerFade],
})
export class HistorialPanelComponent {
  registros = input.required<RegistroGuardado[]>();

  editar = output<RegistroGuardado>();
  eliminar = output<string>();
  exportar = output<RegistroGuardado>();
  limpiar = output<void>();

  expandidos = signal<Set<string>>(new Set());
  mostrarConfirmarLimpiar = signal(false);
  registroPendienteEliminar = signal<RegistroGuardado | null>(null);

  tieneRegistros = computed(() => this.registros().length > 0);

  toggleExpansion(id: string): void {
    this.expandidos.update((set) => {
      const next = new Set(set);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  estaExpandido(id: string): boolean {
    return this.expandidos().has(id);
  }

  onEditar(registro: RegistroGuardado): void {
    this.editar.emit(registro);
  }

  onExportar(registro: RegistroGuardado): void {
    this.exportar.emit(registro);
  }

  /** Abre el modal de confirmacion antes de eliminar */
  solicitarEliminar(registro: RegistroGuardado): void {
    this.registroPendienteEliminar.set(registro);
  }

  /** Confirma la eliminacion y emite el evento al padre */
  confirmarEliminar(): void {
    const registro = this.registroPendienteEliminar();
    if (registro) {
      this.eliminar.emit(registro.id);
      this.registroPendienteEliminar.set(null);
    }
  }

  /** Cancela la eliminacion y cierra el modal */
  cancelarEliminar(): void {
    this.registroPendienteEliminar.set(null);
  }

  onLimpiarTodo(): void {
    this.limpiar.emit();
    this.mostrarConfirmarLimpiar.set(false);
  }

  filtrarDatos(datos: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(datos)) {
      if (!key.startsWith('_')) {
        result[key] = datos[key];
      }
    }
    return result;
  }

  tieneDatosVisibles(datos: Record<string, unknown>): boolean {
    return Object.keys(datos).some((key) => !key.startsWith('_'));
  }
}
