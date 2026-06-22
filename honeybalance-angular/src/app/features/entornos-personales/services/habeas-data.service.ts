import { Injectable, inject } from '@angular/core';
import { Subject } from 'rxjs';
import { UserStorageService } from '../../../core/services/user-storage.service';

const HABEAS_DATA_KEY = 'habeas_data_consentimiento_v1';
const HABEAS_DATA_RECHAZADO_KEY = 'habeas_data_rechazado_v1';
const HABEAS_DATA_VERSION = 'v1';

interface ConsentimientoRegistro {
  version: string;
  fecha: string;
}

/**
 * Gestiona el consentimiento informado (Ley 1581/2012 - Habeas Data) requerido
 * antes de persistir cualquier dato financiero del usuario en los entornos personales.
 */
@Injectable({ providedIn: 'root' })
export class HabeasDataService {
  private userStorage = inject(UserStorageService);

  /** Emite cuando se intenta guardar sin consentimiento; la UI debe mostrar el modal. */
  readonly solicitudConsentimiento$ = new Subject<void>();
  /** Emite justo después de que el usuario acepta, para reintentar guardados pendientes. */
  readonly aceptado$ = new Subject<void>();
  /** Emite cuando un guardado es bloqueado porque el usuario rechazó el consentimiento. */
  readonly bloqueadoPorRechazo$ = new Subject<void>();

  tieneConsentimiento(): boolean {
    return this.userStorage.getItem<ConsentimientoRegistro>(HABEAS_DATA_KEY) !== null;
  }

  haRechazado(): boolean {
    return this.userStorage.getItem<boolean>(HABEAS_DATA_RECHAZADO_KEY) === true;
  }

  solicitar(): void {
    if (this.haRechazado()) {
      this.bloqueadoPorRechazo$.next();
    } else {
      this.solicitudConsentimiento$.next();
    }
  }

  aceptar(): void {
    this.userStorage.setItem<ConsentimientoRegistro>(HABEAS_DATA_KEY, {
      version: HABEAS_DATA_VERSION,
      fecha: new Date().toISOString(),
    });
    this.userStorage.removeItem(HABEAS_DATA_RECHAZADO_KEY);
    this.aceptado$.next();
  }

  rechazar(): void {
    this.userStorage.setItem<boolean>(HABEAS_DATA_RECHAZADO_KEY, true);
  }
}
