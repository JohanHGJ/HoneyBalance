import { Injectable } from '@angular/core';

/**
 * IPC promedio histórico (DANE, 2010–2024) usado como referencia para deflactar
 * proyecciones nominales a valor real. Constante manual — actualizar con la
 * cifra oficial del DANE cuando se disponga de integración en vivo.
 */
export const IPC_ANUAL_REFERENCIA_DEFAULT = 5.5;

@Injectable({ providedIn: 'root' })
export class IpcService {
  ipcAnualReferencia(): number {
    return IPC_ANUAL_REFERENCIA_DEFAULT;
  }

  /** Deflacta un valor nominal proyectado a `meses` en el futuro a su poder de compra actual. */
  valorReal(valorNominal: number, meses: number): number {
    const ipcMensual = this.ipcAnualReferencia() / 100 / 12;
    return valorNominal / Math.pow(1 + ipcMensual, meses);
  }
}
