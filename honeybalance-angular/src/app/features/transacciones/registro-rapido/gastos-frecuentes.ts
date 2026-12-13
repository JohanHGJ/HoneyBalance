import { TransaccionResponseDto } from '../../../core/models/api-models';

export interface GastoFrecuente {
  nombre: string;
  monto: number;
  tipo: 'gasto' | 'ingreso';
  categoria: string;
}

const REPETICIONES_MINIMAS = 3;
const MAXIMO = 5;

const clave = (nombre: string) => nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
const esPosterior = (a: TransaccionResponseDto, b: TransaccionResponseDto) =>
  a.fecha > b.fecha || (a.fecha === b.fecha && a.transaccionId > b.transaccionId);

/** Los movimientos que más se repiten con el mismo nombre, cada uno con los datos de su última vez. */
export function gastosFrecuentes(movimientos: TransaccionResponseDto[]): GastoFrecuente[] {
  const grupos = new Map<string, { veces: number; ultimo: TransaccionResponseDto }>();
  for (const m of movimientos) {
    const k = clave(m.nombre);
    const grupo = grupos.get(k);
    if (!grupo) grupos.set(k, { veces: 1, ultimo: m });
    else {
      grupo.veces++;
      if (esPosterior(m, grupo.ultimo)) grupo.ultimo = m;
    }
  }
  return [...grupos.values()]
    .filter((g) => g.veces >= REPETICIONES_MINIMAS)
    .sort((a, b) => b.veces - a.veces || (esPosterior(a.ultimo, b.ultimo) ? -1 : 1))
    .slice(0, MAXIMO)
    .map(({ ultimo }) => ({ nombre: ultimo.nombre.trim(), monto: ultimo.monto, tipo: ultimo.tipo, categoria: ultimo.categoria ?? '' }));
}
