import { TipoDeuda } from '../models/deuda.model';

/**
 * Tasa de usura certificada por la Superintendencia Financiera de Colombia
 * (Art. 884 Código de Comercio). Valor de referencia manual — debe actualizarse
 * cada vez que la Superfinanciera publique una nueva certificación mensual.
 *
 * Fuente: Superintendencia Financiera de Colombia.
 * Última actualización de referencia: mayo 2026.
 */
export const TASA_USURA_ANUAL_DEFAULT = 27.71;

/** Topes de tasa anual efectiva por tipo de deuda, según certificación vigente. */
export const TOPES_USURA_POR_TIPO_DEUDA: Record<TipoDeuda, number> = {
  consumo: TASA_USURA_ANUAL_DEFAULT,
  hipotecario: 18.42,
  libranza: 21.5,
  microcredito: 41.43,
};
