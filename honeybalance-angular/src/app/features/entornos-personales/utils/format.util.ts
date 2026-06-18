export function generarId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function fechaHoy(): string {
  return new Date().toISOString();
}

export function formatearPorcentaje(valor: number, decimales: number = 1): string {
  return `${redondear(valor, decimales)}%`;
}

export function redondear(valor: number, decimales: number = 2): number {
  const factor = Math.pow(10, decimales);
  return Math.round(valor * factor) / factor;
}

export function formatearMoneda(valor: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}

/** Código de moneda soportado en la configuración de usuario (settings). */
export type CodigoMoneda = 'COP' | 'USD' | 'EUR';

const LOCALE_POR_MONEDA: Record<CodigoMoneda, string> = {
  COP: 'es-CO',
  USD: 'en-US',
  EUR: 'de-DE',
};

/** Separador de miles usado por el locale de cada moneda (para reformateo en vivo). */
export function separadorMilesPorMoneda(moneda: CodigoMoneda = 'COP'): string {
  const parts = new Intl.NumberFormat(LOCALE_POR_MONEDA[moneda] ?? LOCALE_POR_MONEDA.COP).formatToParts(
    1000,
  );
  return parts.find((p) => p.type === 'group')?.value ?? '.';
}

/** Formatea un numero con separadores de miles, segun la moneda activa del usuario, sin simbolo */
export function formatearNumero(valor: number, moneda: CodigoMoneda = 'COP'): string {
  return new Intl.NumberFormat(LOCALE_POR_MONEDA[moneda] ?? LOCALE_POR_MONEDA.COP, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}
