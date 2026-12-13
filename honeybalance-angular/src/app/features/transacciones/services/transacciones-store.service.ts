import { Injectable, inject, signal } from '@angular/core';
import { catchError, finalize, Observable, of, tap, throwError } from 'rxjs';
import {
  TransaccionCreateDto,
  TransaccionResponseDto,
  TransaccionUpdateDto,
} from '../../../core/models/api-models';
import { TransaccionesService } from './transacciones.service';

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutos

@Injectable({ providedIn: 'root' })
export class TransaccionesStoreService {
  private txSvc = inject(TransaccionesService);

  readonly transacciones = signal<TransaccionResponseDto[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private lastFetchedAt: number | null = null;

  private readonly syncStorageKey = 'hb-transacciones-sync-ts';
  private readonly syncChannelName = 'hb-transacciones-sync-channel';
  private syncChannel: BroadcastChannel | null = null;

  constructor() {
    this.openChannel();

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorageSync);
      window.addEventListener('pagehide', this.onPageHide);
      window.addEventListener('pageshow', this.onPageShow);
    }
  }

  private openChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    this.syncChannel = new BroadcastChannel(this.syncChannelName);
    this.syncChannel.addEventListener('message', (event: MessageEvent<string>) => {
      if (event.data === 'reload') {
        this.invalidateCache();
        this.loadAll().subscribe({ error: () => {} });
      }
    });
  }

  private onPageHide = (): void => {
    this.syncChannel?.close();
    this.syncChannel = null;
  };

  private onPageShow = (event: PageTransitionEvent): void => {
    if (!this.syncChannel) this.openChannel();
    if (event.persisted) {
      this.invalidateCache();
      this.loadAll().subscribe({ error: () => {} });
    }
  };

  /** Carga transacciones del servidor, respetando el TTL de caché. */
  loadAll(): Observable<TransaccionResponseDto[]> {
    if (this.isCacheValid()) {
      return of(this.transacciones());
    }

    this.loading.set(true);
    this.error.set(null);

    return this.txSvc.obtenerMisTransacciones().pipe(
      tap((items) => {
        this.transacciones.set(items);
        this.lastFetchedAt = Date.now();
      }),
      catchError((err) => {
        console.error('[TransaccionesStore] Error al cargar transacciones:', err?.status ?? err);
        this.error.set('No se pudieron cargar las transacciones');
        return throwError(() => err);
      }),
      finalize(() => this.loading.set(false)),
    );
  }

  /** Fuerza recarga desde el servidor ignorando el caché. */
  forceReload(): Observable<TransaccionResponseDto[]> {
    this.invalidateCache();
    return this.loadAll();
  }

  create(dto: TransaccionCreateDto): Observable<TransaccionResponseDto> {
    this.error.set(null);
    return this.txSvc.crear(dto).pipe(
      tap((created) => {
        this.transacciones.update((list) => [
          created,
          ...list.filter((item) => item.transaccionId !== created.transaccionId),
        ]);
        this.lastFetchedAt = Date.now();
        this.notifyExternalSync();
        this.renovarCopiaSinConexion();
      }),
      catchError((err) => {
        console.error('[TransaccionesStore] Error al crear transacción:', err?.status ?? err);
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
        this.lastFetchedAt = Date.now();
        this.notifyExternalSync();
        this.renovarCopiaSinConexion();
      }),
      catchError((err) => {
        console.error('[TransaccionesStore] Error al actualizar transacción id=%d:', id, err?.status ?? err);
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
        this.lastFetchedAt = Date.now();
        this.notifyExternalSync();
        this.renovarCopiaSinConexion();
      }),
      catchError((err) => {
        console.error('[TransaccionesStore] Error al eliminar transacción id=%d:', id, err?.status ?? err);
        this.error.set('No se pudo eliminar la transacción');
        return throwError(() => err);
      }),
    );
  }

  /**
   * El service worker guarda la última respuesta del listado para leerla sin conexión.
   * Tras cada cambio se vuelve a pedir para que esa copia no quede atrasada.
   */
  private renovarCopiaSinConexion(): void {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return;
    this.txSvc.obtenerMisTransacciones().subscribe({
      next: (items) => this.transacciones.set(items),
      error: () => {},
    });
  }

  private isCacheValid(): boolean {
    if (this.lastFetchedAt === null) return false;
    if (this.transacciones().length === 0) return false;
    return Date.now() - this.lastFetchedAt < CACHE_TTL_MS;
  }

  private invalidateCache(): void {
    this.lastFetchedAt = null;
  }

  private onStorageSync = (event: StorageEvent): void => {
    if (event.key !== this.syncStorageKey || !event.newValue) return;
    this.invalidateCache();
    this.loadAll().subscribe({ error: () => {} });
  };

  private notifyExternalSync(): void {
    this.syncChannel?.postMessage('reload');
    localStorage.setItem(this.syncStorageKey, Date.now().toString());
  }
}
