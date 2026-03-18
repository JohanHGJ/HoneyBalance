import { Injectable, inject, signal } from '@angular/core';
import { TransaccionesService } from '../../transacciones/services/transacciones.service';
import { TransaccionResponseDto } from '../../../core/models/api-models';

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
  private txSvc = inject(TransaccionesService);

  readonly transacciones = signal<Transaccion[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * Carga transacciones del backend y las mapea al formato legacy.
   * Debe llamarse desde ngOnInit del componente que lo consume.
   */
  cargarTransacciones(): void {
    this.loading.set(true);
    this.error.set(null);

    this.txSvc.obtenerMisTransacciones().subscribe({
      next: (data) => {
        this.transacciones.set(data.map(this.mapToLegacy));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando transacciones para dashboard:', err);
        this.error.set('No se pudieron cargar las transacciones');
        this.loading.set(false);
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
