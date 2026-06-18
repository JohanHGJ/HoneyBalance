import { Injectable } from '@angular/core';
import { TipoDeuda } from '../models/deuda.model';
import { TASA_USURA_ANUAL_DEFAULT, TOPES_USURA_POR_TIPO_DEUDA } from '../constants/topes-usura.constants';

export interface ValidacionTasa {
  valida: boolean;
  tope: number;
  mensaje?: string;
}

@Injectable({ providedIn: 'root' })
export class TasaUsuraService {
  tasaUsuraVigente(tipoDeuda: TipoDeuda = 'consumo'): number {
    return TOPES_USURA_POR_TIPO_DEUDA[tipoDeuda] ?? TASA_USURA_ANUAL_DEFAULT;
  }

  validarTasa(tasaAnual: number, tipoDeuda: TipoDeuda = 'consumo'): ValidacionTasa {
    const tope = this.tasaUsuraVigente(tipoDeuda);
    if (tasaAnual <= tope) {
      return { valida: true, tope };
    }
    return {
      valida: false,
      tope,
      mensaje: `La tasa ingresada (${tasaAnual}% anual) supera la tasa de usura certificada por la Superintendencia Financiera para este tipo de deuda (${tope}% anual).`,
    };
  }
}
