import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ClaseIva } from '../../models/empresa.models';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { ImpuestosForm, documentoDe } from '../../utils/impuestos';
import { MontoEmpresaDirective } from '../../directives/monto-empresa.directive';

const CLASES_IVA: { valor: ClaseIva; nombre: string }[] = [
  { valor: 'no_aplica', nombre: 'No aplica' },
  { valor: 'gravado', nombre: 'Gravado' },
  { valor: 'exento', nombre: 'Exento' },
  { valor: 'excluido', nombre: 'Excluido' },
];

/** Bloque opcional de impuestos de un ingreso, gasto o factura. No calcula nada: eso lo hace el servidor al guardar. */
@Component({
  selector: 'app-empresa-impuestos-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MontoEmpresaDirective],
  templateUrl: './empresa-impuestos-form.component.html',
  styleUrl: './empresa-impuestos-form.component.scss',
})
export class EmpresaImpuestosFormComponent {
  private readonly store = inject(EmpresaStoreService);
  protected readonly cfg = inject(EmpresaConfigService);

  readonly form = model.required<ImpuestosForm>();
  /** Fecha del registro: los conceptos de retención y la UVT son los vigentes ese día. */
  readonly fecha = input('');
  /** En un gasto el tercero es un proveedor; en un ingreso o una factura, un cliente. */
  readonly esGasto = input(false);

  protected readonly clasesIva = CLASES_IVA;
  /** Las únicas tarifas de IVA que acepta la API. */
  protected readonly tarifasIva = [19, 5, 0];
  protected readonly documentoDe = documentoDe;

  protected readonly terceros = computed(() => {
    const otroRol = this.esGasto() ? 'cliente' : 'proveedor';
    return this.store.terceros().filter(t => t.rol !== otroRol);
  });

  protected readonly conceptos = computed(() => this.store.parametros()?.conceptos ?? []);

  protected readonly concepto = computed(() =>
    this.conceptos().find(c => c.clave === this.form().conceptoRetencion),
  );

  private readonly abierto = computed(() => this.form().abierto);

  constructor() {
    effect(() => {
      if (this.abierto()) void this.store.cargarParametros(this.fecha() || undefined);
    });
  }

  protected cambiar<K extends keyof ImpuestosForm>(campo: K, valor: ImpuestosForm[K]): void {
    this.form.update(f => ({ ...f, [campo]: valor }));
  }

  protected cambiarClase(clase: ClaseIva): void {
    this.form.update(f => ({ ...f, claseIva: clase, tarifaIva: clase === 'gravado' ? f.tarifaIva || this.tarifasIva[0] : 0 }));
  }
}
