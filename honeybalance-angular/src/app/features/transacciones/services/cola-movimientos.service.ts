import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, fromEvent } from 'rxjs';
import { TransaccionCreateDto, TransaccionResponseDto } from '../../../core/models/api-models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { CLAVE_MOVIMIENTOS_PENDIENTES } from '../../../core/utils/datos-sin-conexion.util';
import { TransaccionesStoreService } from './transacciones-store.service';

export interface MovimientoPendiente {
  idCliente: string;
  dto: TransaccionCreateDto;
  /** Mayor id del servidor conocido antes de un envío que quedó sin respuesta; null si aún no se ha intentado. */
  ultimoId: number | null;
}

const mismoMovimiento = (t: TransaccionResponseDto, dto: TransaccionCreateDto): boolean =>
  t.nombre === dto.nombre &&
  Number(t.monto) === dto.monto &&
  t.tipo === dto.tipo &&
  t.fecha.slice(0, 10) === dto.fecha.slice(0, 10) &&
  (t.categoria ?? '') === (dto.categoria ?? '');

/** Un 4xx es definitivo salvo los que dependen de la sesión o del momento (se reintentan). */
const rechazado = (error: { status?: number }): boolean => {
  const estado = error?.status ?? 0;
  return estado >= 400 && estado < 500 && ![401, 403, 408, 429].includes(estado);
};

/**
 * Movimientos creados sin conexión, guardados en el dispositivo hasta poder enviarlos.
 * ponytail: vive en localStorage (unos 5 MB por origen y escritura síncrona); basta para decenas
 * de movimientos. Si la cola tuviera que guardar miles o fotos, pasar a IndexedDB.
 */
@Injectable({ providedIn: 'root' })
export class ColaMovimientosService {
  private store = inject(TransaccionesStoreService);
  private almacen = inject(UserStorageService);
  private toast = inject(ToastService);

  readonly pendientes = signal<MovimientoPendiente[]>([]);
  private enviando = false;

  constructor() {
    // Cada usuario tiene su cola: al entrar o salir alguien se lee la suya y se intenta enviar.
    inject(AuthService)
      .currentUser$.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.pendientes.set(this.almacen.getItem<MovimientoPendiente[]>(CLAVE_MOVIMIENTOS_PENDIENTES) ?? []);
        void this.enviar();
      });
    fromEvent(window, 'online')
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.enviar());
  }

  encolar(dto: TransaccionCreateDto, ultimoId: number | null = null): void {
    const idCliente = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    this.guardar([...this.pendientes(), { idCliente, dto, ultimoId }]);
  }

  descartar(idCliente: string): void {
    this.guardar(this.pendientes().filter((p) => p.idCliente !== idCliente));
  }

  async enviar(): Promise<void> {
    if (this.enviando || this.pendientes().length === 0 || !navigator.onLine) return;
    this.enviando = true;
    let enviados = 0;
    try {
      const lista = await firstValueFrom(this.store.forceReload());
      const mayorId = lista.reduce((max, t) => Math.max(max, t.transaccionId), 0);
      const reconocidos = new Set<number>();

      for (const pendiente of this.pendientes()) {
        if (!this.pendientes().some((p) => p.idCliente === pendiente.idCliente)) continue;

        // La API no admite clave de idempotencia. Si un envío anterior quedó sin respuesta, se da
        // por recibido cuando el servidor ya tiene un movimiento idéntico creado después de aquel intento.
        const ultimoId = pendiente.ultimoId;
        const recibido =
          ultimoId !== null &&
          lista.find(
            (t) => t.transaccionId > ultimoId && !reconocidos.has(t.transaccionId) && mismoMovimiento(t, pendiente.dto),
          );
        if (recibido) {
          reconocidos.add(recibido.transaccionId);
          this.descartar(pendiente.idCliente);
          enviados++;
          continue;
        }

        // Se anota antes de enviar: si la app se cierra a mitad del envío, el siguiente intento sabrá comparar.
        this.guardar(
          this.pendientes().map((p) => (p.idCliente === pendiente.idCliente ? { ...p, ultimoId: mayorId } : p)),
        );
        try {
          await firstValueFrom(this.store.create(pendiente.dto));
          this.descartar(pendiente.idCliente);
          enviados++;
        } catch (error) {
          if (!rechazado(error as { status?: number })) break;
          this.descartar(pendiente.idCliente);
          this.toast.error(
            `El servidor no aceptó «${pendiente.dto.nombre}» y se quitó de los pendientes. Regístralo de nuevo si hace falta.`,
            'Movimiento rechazado',
          );
        }
      }
    } catch {
      // Sin red o sin servidor: los pendientes siguen en la cola para el próximo intento.
    } finally {
      this.enviando = false;
    }
    if (enviados > 0) {
      this.toast.success(enviados === 1 ? 'Se envió 1 movimiento pendiente' : `Se enviaron ${enviados} movimientos pendientes`);
    }
  }

  private guardar(pendientes: MovimientoPendiente[]): void {
    this.pendientes.set(pendientes);
    this.almacen.setItem(CLAVE_MOVIMIENTOS_PENDIENTES, pendientes);
  }
}
