import { Injectable, computed, inject } from '@angular/core';
import { TransaccionResponseDto } from '../../../core/models/api-models';
import { TransaccionesStoreService } from '../../transacciones/services/transacciones-store.service';

/**
 * Interfaz legacy que consumen los subcomponentes del dashboard
 * (grafica-flujo, transacciones-recientes, mi-resumen).
 * Monto positivo = ingreso, negativo = gasto.
 */
export interface Transaccion {
  id: number;
  fecha: string;
  descripcion: string;
  monto: number;
  categoria: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardPersonalService {
  private txStore = inject(TransaccionesStoreService);

  readonly transacciones = computed<Transaccion[]>(() =>
    this.txStore.transacciones().map((tx) => this.mapToLegacy(tx)),
  );
  readonly loading = this.txStore.loading;
  readonly error = this.txStore.error;

  /**
   * Carga transacciones del backend y las mapea al formato legacy.
   * Debe llamarse desde ngOnInit del componente que lo consume.
   */
  cargarTransacciones(): void {
    this.txStore.loadAll().subscribe({
      error: () => {
        // El store ya setea error para los consumidores.
      },
    });
  }

  calcularPatrimonioNeto(): number {
    return this.transacciones().reduce((sum, t) => sum + t.monto, 0);
  }

  private mapToLegacy(dto: TransaccionResponseDto): Transaccion {
    return {
      id: dto.transaccionId,
      fecha: dto.fecha,
      descripcion: dto.nombre,
      monto: dto.tipo === 'ingreso' ? dto.monto : -dto.monto,
      categoria: dto.categoria ?? 'Sin categoría',
    };
  }
}
