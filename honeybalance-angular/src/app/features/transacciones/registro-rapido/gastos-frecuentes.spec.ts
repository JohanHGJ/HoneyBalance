import { TransaccionResponseDto } from '../../../core/models/api-models';
import { gastosFrecuentes } from './gastos-frecuentes';

let siguienteId = 1;
const mov = (nombre: string, monto: number, fecha: string, extra: Partial<TransaccionResponseDto> = {}) =>
  ({ transaccionId: siguienteId++, usuarioId: 1, nombre, monto, tipo: 'gasto', fecha, categoria: 'Alimentación', fechaCreacion: '', ...extra }) as TransaccionResponseDto;
const veces = (n: number, nombre: string, monto: number, dia: number, extra: Partial<TransaccionResponseDto> = {}) =>
  Array.from({ length: n }, (_, i) => mov(nombre, monto, `2026-11-${String(dia + i).padStart(2, '0')}`, extra));

describe('gastosFrecuentes', () => {
  it('no propone nada si ningún movimiento se repite al menos tres veces', () => {
    expect(gastosFrecuentes([])).toEqual([]);
    expect(gastosFrecuentes([...veces(2, 'Almuerzo', 18000, 1), mov('Taxi', 9000, '2026-11-05')])).toEqual([]);
  });

  it('propone el que se repite tres veces con los datos de la última vez', () => {
    const lista = [
      mov('Almuerzo', 15000, '2026-11-01'),
      mov('Almuerzo', 18000, '2026-11-20', { categoria: 'Entretenimiento' }),
      mov('Almuerzo', 16000, '2026-11-10'),
    ];
    expect(gastosFrecuentes(lista)).toEqual([{ nombre: 'Almuerzo', monto: 18000, tipo: 'gasto', categoria: 'Entretenimiento' }]);
  });

  it('junta los nombres que solo cambian en mayúsculas, tildes o espacios y muestra el más reciente', () => {
    const lista = [mov('cafe', 4000, '2026-11-01'), mov(' CAFÉ ', 4500, '2026-11-02'), mov('Café  ', 5000, '2026-11-03')];
    expect(gastosFrecuentes(lista)).toEqual([jasmine.objectContaining({ nombre: 'Café', monto: 5000 })]);
  });

  it('con la misma fecha, la última vez es el movimiento creado después', () => {
    const lista = [mov('Bus', 2900, '2026-11-03'), mov('Bus', 3200, '2026-11-03'), mov('Bus', 3000, '2026-11-01')];
    expect(gastosFrecuentes(lista)[0].monto).toBe(3200);
  });

  it('ordena por repeticiones y, si empatan, por el más reciente', () => {
    const lista = [...veces(3, 'Taxi', 9000, 1), ...veces(5, 'Almuerzo', 18000, 1), ...veces(3, 'Café', 4500, 10)];
    expect(gastosFrecuentes(lista).map((f) => f.nombre)).toEqual(['Almuerzo', 'Café', 'Taxi']);
  });

  it('entrega cinco como máximo', () => {
    const lista = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7'].flatMap((nombre, i) => veces(3 + i, nombre, 1000, 1));
    expect(gastosFrecuentes(lista).map((f) => f.nombre)).toEqual(['G7', 'F6', 'E5', 'D4', 'C3']);
  });

  it('conserva el tipo del movimiento y tolera que no tenga categoría', () => {
    const lista = veces(3, 'Nómina', 2850000, 1, { tipo: 'ingreso', categoria: undefined });
    expect(gastosFrecuentes(lista)).toEqual([{ nombre: 'Nómina', monto: 2850000, tipo: 'ingreso', categoria: '' }]);
  });
});
