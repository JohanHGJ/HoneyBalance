import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmpresaBadgeComponent } from '../../components/empresa-badge/empresa-badge.component';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { EmpresaStoreService } from '../../services/empresa-store.service';

@Component({
  selector: 'app-empresa-impuestos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, EmpresaBadgeComponent],
  templateUrl: './empresa-impuestos.component.html',
  styleUrl: './empresa-impuestos.component.scss',
})
export class EmpresaImpuestosComponent {
  readonly store = inject(EmpresaStoreService);
  readonly cfg = inject(EmpresaConfigService);

  desde = '';
  hasta = '';
  readonly consultando = signal(false);
  readonly error = signal<string | null>(null);

  readonly uvt = computed(() => this.store.parametros()?.parametros?.['uvt']);

  constructor() {
    void this.store.cargarObligaciones();
    void this.store.cargarParametros();
    void this.consultar();
  }

  /** Sin fechas el servidor resume el mes en curso; el periodo que devuelve llena el formulario. */
  async consultar(): Promise<void> {
    this.consultando.set(true);
    this.error.set(await this.store.cargarImpuestos(this.desde || undefined, this.hasta || undefined));
    const resumen = this.store.impuestos();
    if (!this.error() && resumen) {
      this.desde = resumen.desde;
      this.hasta = resumen.hasta;
    }
    this.consultando.set(false);
  }
}
