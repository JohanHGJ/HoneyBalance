import { Injectable } from '@angular/core';

/**
 * TRM oficial (Banco de la República) de referencia. Constante manual —
 * actualizar periódicamente; no hay integración HTTP en esta entrega.
 */
export const TRM_DEFAULT = 4050;

@Injectable({ providedIn: 'root' })
export class TrmService {
  trmActual(): number {
    return TRM_DEFAULT;
  }

  convertirUsdACop(montoUsd: number): number {
    return montoUsd * this.trmActual();
  }
}
