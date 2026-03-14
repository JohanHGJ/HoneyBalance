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

/** Formatea un numero con separadores de miles (es-CO) sin simbolo de moneda */
export function formatearNumero(valor: number): string {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
}
