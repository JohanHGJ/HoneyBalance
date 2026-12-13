import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, fromEvent } from 'rxjs';
import { TransaccionCreateDto, TransaccionResponseDto, TransaccionUpdateDto } from '../../../core/models/api-models';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserStorageService } from '../../../core/services/user-storage.service';
import { CLAVE_MOVIMIENTOS_PENDIENTES } from '../../../core/utils/datos-sin-conexion.util';
import { TransaccionesStoreService } from './transacciones-store.service';

/** `idCliente` viaja como clave de idempotencia: la API devuelve el movimiento ya creado si el envío se repite. */
export interface CreacionPendiente {
  tipo: 'crear';
  idCliente: string;
  dto: TransaccionCreateDto;
}

export interface EdicionPendiente {
  tipo: 'editar';
  id: number;
  dto: TransaccionUpdateDto;
}

export interface BorradoPendiente {
  tipo: 'borrar';
  id: number;
  nombre: string;
}

export type OperacionPendiente = CreacionPendiente | EdicionPendiente | BorradoPendiente;

const mismoMovimiento = (t: TransaccionResponseDto, dto: TransaccionCreateDto): boolean =>
  t.nombre === dto.nombre &&
  Number(t.monto) === dto.monto &&
  t.tipo === dto.tipo &&
  t.fecha.slice(0, 10) === dto.fecha.slice(0, 10) &&
  (t.categoria ?? '') === (dto.categoria ?? '');

/** Un 4xx es definitivo salvo los que dependen de la sesión o del momento (se reintentan). */
const rechazado = (estado: number): boolean => estado >= 400 && estado < 500 && ![401, 403, 408, 429].includes(estado);

/**
 * Cambios hechos sin conexión (crear, editar y borrar movimientos), guardados en el dispositivo
 * y aplicados en orden al volver la red.
 * ponytail: vive en localStorage (unos 5 MB por origen y escritura síncrona); basta para decenas
 * de movimientos. Si la cola tuviera que guardar miles o fotos, pasar a IndexedDB.
 * ponytail: la última escritura gana. Un cambio hecho desde otro dispositivo mientras este estaba
 * sin conexión se pisa sin avisar; detectarlo exigiría que la API llevara una versión por movimiento.
 */
@Injectable({ providedIn: 'root' })
export class ColaMovimientosService {
  private store = inject(TransaccionesStoreService);
  private almacen = inject(UserStorageService);
  private toast = inject(ToastService);

  readonly operaciones = signal<OperacionPendiente[]>([]);
  private enviando = false;

  constructor() {
    // Cada usuario tiene su cola: al entrar o salir alguien se lee la suya y se intenta enviar.
    inject(AuthService)
      .currentUser$.pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.operaciones.set(this.leer());
        void this.enviar();
      });
    fromEvent(window, 'online')
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.enviar());
  }

  encolar(dto: TransaccionCreateDto, idCliente: string = crypto.randomUUID()): void {
    this.guardar([...this.operaciones(), { tipo: 'crear', idCliente, dto }]);
  }

  /** Cambia un movimiento que todavía no se ha enviado: al sincronizar sale una sola alta con los valores finales. */
  editarPendiente(idCliente: string, cambios: TransaccionUpdateDto): void {
    this.guardar(
      this.operaciones().map((o) =>
        o.tipo === 'crear' && o.idCliente === idCliente ? { ...o, dto: { ...o.dto, ...cambios } } : o,
      ),
    );
  }

  descartar(idCliente: string): void {
    this.guardar(this.operaciones().filter((o) => !(o.tipo === 'crear' && o.idCliente === idCliente)));
  }

  editar(id: number, dto: TransaccionUpdateDto): void {
    const previa = this.operaciones().find((o) => o.tipo === 'editar' && o.id === id);
    const fundida: EdicionPendiente = { tipo: 'editar', id, dto: { ...(previa as EdicionPendiente | undefined)?.dto, ...dto } };
    this.guardar(previa ? this.operaciones().map((o) => (o === previa ? fundida : o)) : [...this.operaciones(), fundida]);
  }

  /** Una edición pendiente del mismo movimiento sobra: solo se envía el borrado. */
  borrar(id: number, nombre: string): void {
    this.guardar([...this.sinCambiosDe(id), { tipo: 'borrar', id, nombre }]);
  }

  deshacerBorrado(id: number): void {
    this.guardar(this.sinCambiosDe(id));
  }

  async enviar(): Promise<void> {
    if (this.enviando || this.operaciones().length === 0 || !navigator.onLine) return;
    this.enviando = true;
    let enviadas = 0;
    let interrumpido = false;
    try {
      for (const operacion of this.operaciones()) {
        if (!this.operaciones().includes(operacion)) continue;
        try {
          await this.aplicar(operacion);
          // Si el usuario la cambió durante el envío, la versión nueva sigue en la cola y sale en la siguiente pasada.
          if (this.operaciones().includes(operacion)) enviadas++;
        } catch (error) {
          const estado = (error as { status?: number })?.status ?? 0;
          if (!rechazado(estado)) {
            interrumpido = true;
            break;
          }
          this.avisarDescarte(operacion, estado);
        }
        this.guardar(this.operaciones().filter((o) => o !== operacion));
      }
    } finally {
      this.enviando = false;
    }
    if (enviadas > 0) {
      this.toast.success(enviadas === 1 ? 'Se envió 1 cambio pendiente' : `Se enviaron ${enviadas} cambios pendientes`);
    }
    if (!interrumpido) void this.enviar();
  }

  private async aplicar(operacion: OperacionPendiente): Promise<void> {
    if (operacion.tipo === 'editar') {
      await firstValueFrom(this.store.update(operacion.id, operacion.dto));
    } else if (operacion.tipo === 'borrar') {
      await firstValueFrom(this.store.remove(operacion.id));
    } else {
      const { nombre, monto, tipo, fecha, categoria } = operacion.dto;
      const creado = await firstValueFrom(this.store.create({ ...operacion.dto, claveIdempotencia: operacion.idCliente }));
      // Un envío anterior pudo llegar sin que se recibiera la respuesta y el usuario cambiar después el pendiente:
      // la API devuelve entonces el movimiento con los valores viejos y hay que corregirlo.
      if (!mismoMovimiento(creado, operacion.dto)) {
        await firstValueFrom(this.store.update(creado.transaccionId, { nombre, monto, tipo, fecha, categoria }));
      }
    }
  }

  private avisarDescarte(operacion: OperacionPendiente, estado: number): void {
    const nombre = `«${operacion.tipo === 'borrar' ? operacion.nombre : operacion.dto.nombre}»`;
    if (operacion.tipo === 'crear') {
      this.toast.error(
        `El servidor no aceptó ${nombre} y se quitó de los pendientes. Regístralo de nuevo si hace falta.`,
        'Movimiento rechazado',
      );
    } else if (estado !== 404) {
      this.toast.error(`El servidor no aceptó el cambio pendiente de ${nombre} y se descartó.`, 'Cambio rechazado');
    } else if (operacion.tipo === 'editar') {
      this.toast.warning(`${nombre} ya no existe en el servidor. El cambio pendiente se descartó.`, 'Movimiento eliminado');
    } else {
      this.toast.info(`${nombre} ya estaba eliminado en el servidor.`);
    }
  }

  private sinCambiosDe(id: number): OperacionPendiente[] {
    return this.operaciones().filter((o) => o.tipo === 'crear' || o.id !== id);
  }

  /** Los pendientes guardados por versiones anteriores no llevaban `tipo`: eran todos altas. */
  private leer(): OperacionPendiente[] {
    const guardadas = this.almacen.getItem<(OperacionPendiente | Omit<CreacionPendiente, 'tipo'>)[]>(CLAVE_MOVIMIENTOS_PENDIENTES) ?? [];
    return guardadas.map((o) => ('tipo' in o ? o : { tipo: 'crear', idCliente: o.idCliente, dto: o.dto }));
  }

  private guardar(operaciones: OperacionPendiente[]): void {
    this.operaciones.set(operaciones);
    this.almacen.setItem(CLAVE_MOVIMIENTOS_PENDIENTES, operaciones);
  }
}
