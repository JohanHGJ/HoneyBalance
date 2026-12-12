import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmpresaBadgeComponent } from '../../components/empresa-badge/empresa-badge.component';
import { EmpresaSectionCardComponent } from '../../components/empresa-section-card/empresa-section-card.component';
import { RolTercero, TIPOS_DOCUMENTO, Tercero, TerceroGuardar, TipoPersona } from '../../models/empresa.models';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { documentoDe } from '../../utils/impuestos';

type TerceroForm = Omit<TerceroGuardar, 'tipoPersona'> & { tipoPersona: TipoPersona | '' };

const VACIO: TerceroForm = {
  rol: 'cliente', tipoPersona: '', tipoDocumento: '31', numeroDocumento: '', nombre: '',
  responsableIva: false, declaranteRenta: true, regimenSimple: false, autorretenedor: false, granContribuyente: false,
  municipio: '', correo: '', telefono: '', direccion: '',
};

const ROLES: { valor: RolTercero; nombre: string }[] = [
  { valor: 'cliente', nombre: 'Cliente' },
  { valor: 'proveedor', nombre: 'Proveedor' },
  { valor: 'ambos', nombre: 'Cliente y proveedor' },
];

const CALIDADES: { campo: 'responsableIva' | 'declaranteRenta' | 'regimenSimple' | 'autorretenedor' | 'granContribuyente'; nombre: string }[] = [
  { campo: 'responsableIva', nombre: 'Responsable de IVA' },
  { campo: 'declaranteRenta', nombre: 'Declarante de renta' },
  { campo: 'regimenSimple', nombre: 'Régimen simple' },
  { campo: 'autorretenedor', nombre: 'Autorretenedor' },
  { campo: 'granContribuyente', nombre: 'Gran contribuyente' },
];

@Component({
  selector: 'app-empresa-terceros',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, EmpresaSectionCardComponent, EmpresaBadgeComponent],
  templateUrl: './empresa-terceros.component.html',
  styleUrl: './empresa-terceros.component.scss',
})
export class EmpresaTercerosComponent {
  readonly store = inject(EmpresaStoreService);

  readonly roles = ROLES;
  readonly calidades = CALIDADES;
  readonly tiposDocumento = TIPOS_DOCUMENTO;
  readonly documentoDe = documentoDe;

  readonly modal = signal(false);
  readonly editando = signal<Tercero | null>(null);
  readonly porEliminar = signal<Tercero | null>(null);
  readonly guardando = signal(false);
  /** Motivo con el que el servidor rechazó el último intento. */
  readonly error = signal<string | null>(null);

  form: TerceroForm = { ...VACIO };

  nombreRol(rol: RolTercero): string {
    return ROLES.find(r => r.valor === rol)?.nombre ?? rol;
  }

  calidadesDe(t: Tercero): string {
    return CALIDADES.filter(c => t[c.campo]).map(c => c.nombre).join(', ');
  }

  abrir(tercero?: Tercero): void {
    this.editando.set(tercero ?? null);
    this.form = tercero
      ? {
          rol: tercero.rol, tipoPersona: tercero.tipoPersona ?? '', tipoDocumento: tercero.tipoDocumento,
          numeroDocumento: tercero.numeroDocumento, nombre: tercero.nombre,
          responsableIva: tercero.responsableIva, declaranteRenta: tercero.declaranteRenta, regimenSimple: tercero.regimenSimple,
          autorretenedor: tercero.autorretenedor, granContribuyente: tercero.granContribuyente,
          municipio: tercero.municipio ?? '', correo: tercero.correo ?? '', telefono: tercero.telefono ?? '', direccion: tercero.direccion ?? '',
        }
      : { ...VACIO };
    this.error.set(null);
    this.modal.set(true);
  }

  cerrar(): void { this.modal.set(false); }

  async guardar(): Promise<void> {
    const nombre = this.form.nombre.trim();
    const numeroDocumento = this.form.numeroDocumento.trim();
    if (!nombre || !numeroDocumento || this.guardando()) return;

    this.guardando.set(true);
    const datos: TerceroGuardar = { ...this.form, nombre, numeroDocumento, tipoPersona: this.form.tipoPersona || undefined };
    const error = await this.store.guardarTercero(datos, this.editando()?.id);
    this.guardando.set(false);
    this.error.set(error);
    if (!error) this.cerrar();
  }

  pedirEliminar(tercero: Tercero): void {
    this.error.set(null);
    this.porEliminar.set(tercero);
  }

  async eliminar(): Promise<void> {
    const tercero = this.porEliminar();
    if (!tercero) return;
    const error = await this.store.eliminarTercero(tercero.id);
    this.error.set(error);
    if (!error) this.porEliminar.set(null);
  }
}
