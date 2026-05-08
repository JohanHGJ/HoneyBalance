import { Injectable, inject, signal } from '@angular/core';
import { catchError, finalize, Observable, tap, throwError } from 'rxjs';
import {
  TransaccionCreateDto,
  TransaccionResponseDto,
  TransaccionUpdateDto,
} from '../../../core/models/api-models';
import { TransaccionesService } from './transacciones.service';

@Injectable({ providedIn: 'root' })
export class TransaccionesStoreService {
  private txSvc = inject(TransaccionesService);

  readonly transacciones = signal<TransaccionResponseDto[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly syncStorageKey = 'hb-transacciones-sync-ts';
  private readonly syncChannelName = 'hb-transacciones-sync-channel';
  private syncChannel: BroadcastChannel | null = null;

  constructor() {
    this.openChannel();

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorageSync);
      // Cerrar el BroadcastChannel al salir para permitir bfcache
      window.addEventListener('pagehide', this.onPageHide);
      window.addEventListener('pageshow', this.onPageShow);
    }
  }

  private openChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    this.syncChannel = new BroadcastChannel(this.syncChannelName);
    this.syncChannel.addEventListener('message', (event: MessageEvent<string>) => {
      if (event.data === 'reload') {
        this.loadAll().subscribe({ error: () => {} });
      }
    });
  }

  private onPageHide = (): void => {
    this.syncChannel?.close();
    this.syncChannel = null;
  };

  private onPageShow = (event: PageTransitionEvent): void => {
    // Si la página viene de bfcache, reabrir el canal y refrescar datos
    if (!this.syncChannel) this.openChannel();
    if (event.persisted) {
      this.loadAll().subscribe({ error: () => {} });
    }
  };

  loadAll(): Observable<TransaccionResponseDto[]> {
    this.loading.set(true);
    this.error.set(null);

    return this.txSvc.obtenerMisTransacciones().pipe(
      tap((items) => {
        this.transacciones.set(items);
      }),
      catchError((err) => {
        this.error.set('No se pudieron cargar las transacciones');
        return throwError(() => err);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  create(dto: TransaccionCreateDto): Observable<TransaccionResponseDto> {
    this.error.set(null);
    return this.txSvc.crear(dto).pipe(
      tap((created) => {
        this.transacciones.update((list) => [
          created,
          ...list.filter((item) => item.transaccionId !== created.transaccionId),
        ]);
        this.notifyExternalSync();
      }),
      catchError((err) => {
        this.error.set('No se pudo crear la transacción');
        return throwError(() => err);
      }),
    );
  }

  update(id: number, dto: TransaccionUpdateDto): Observable<TransaccionResponseDto> {
    this.error.set(null);
    return this.txSvc.actualizar(id, dto).pipe(
      tap((updated) => {
        this.transacciones.update((list) =>
          list.map((item) => (item.transaccionId === id ? updated : item)),
        );
        this.notifyExternalSync();
      }),
      catchError((err) => {
        this.error.set('No se pudo actualizar la transacción');
        return throwError(() => err);
      }),
    );
  }

  remove(id: number): Observable<void> {
    this.error.set(null);
    return this.txSvc.eliminar(id).pipe(
      tap(() => {
        this.transacciones.update((list) => list.filter((item) => item.transaccionId !== id));
        this.notifyExternalSync();
      }),
      catchError((err) => {
        this.error.set('No se pudo eliminar la transacción');
        return throwError(() => err);
      }),
    );
  }

  private onStorageSync = (event: StorageEvent): void => {
    if (event.key !== this.syncStorageKey || !event.newValue) return;
    this.loadAll().subscribe({
      error: () => {
        // Mantener estado actual si falla una recarga remota.
      },
    });
  };

  private notifyExternalSync(): void {
    this.syncChannel?.postMessage('reload');
    localStorage.setItem(this.syncStorageKey, Date.now().toString());
  }
}
