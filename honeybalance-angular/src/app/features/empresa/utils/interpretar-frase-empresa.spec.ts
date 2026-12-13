import { Tercero } from '../models/empresa.models';
import { interpretarFraseEmpresa } from './interpretar-frase-empresa';

const HOY = '2026-12-13';
const TERCEROS = [{ id: 't1', nombre: 'Inmobiliaria Sur' }, { id: 't2', nombre: 'Éxito' }] as Tercero[];
const leer = (frase: string, tipo: 'gasto' | 'ingreso' = 'gasto') => interpretarFraseEmpresa(frase, HOY, tipo, TERCEROS);

describe('interpretarFraseEmpresa', () => {
  it('sin mencionar IVA guarda solo el monto', () => {
    const m = leer('papelería 80 mil');
    expect(m.monto).toBe(80000);
    expect(m.tarifaIva).toBeNull();
    expect(m.etiquetas).toEqual(['Sin IVA']);
  });

  it('"sin IVA" y "no tiene IVA" no aplican impuesto ni quedan en el concepto', () => {
    for (const frase of ['hosting 120 mil sin IVA', 'hosting 120 mil no tiene iva']) {
      const m = leer(frase);
      expect(m.tarifaIva).toBeNull();
      expect(m.monto).toBe(120000);
      expect(m.nombre.toLowerCase()).not.toContain('iva');
    }
  });

  it('"con IVA", "más IVA" y "tiene IVA" toman el monto como base al 19 %', () => {
    for (const frase of ['publicidad 500 mil con IVA', 'publicidad 500 mil más iva', 'publicidad tiene IVA 500 mil']) {
      const m = leer(frase);
      expect(m.tarifaIva).withContext(frase).toBe(19);
      expect(m.monto).withContext(frase).toBe(500000);
      expect(m.nombre.toLowerCase()).not.toContain('iva');
    }
  });

  it('la tarifa dicha no se confunde con el monto', () => {
    const m = leer('insumos 200 mil con IVA del 5%');
    expect(m.tarifaIva).toBe(5);
    expect(m.monto).toBe(200000);
    expect(leer('insumos 200 mil iva del 19 por ciento').tarifaIva).toBe(19);
  });

  it('pagar el impuesto no es un gasto gravado', () => {
    expect(leer('pago del IVA a la DIAN 900 mil').tarifaIva).toBeNull();
  });

  it('enlaza un tercero registrado sin importar tildes ni mayúsculas', () => {
    const m = leer('arriendo de la bodega a inmobiliaria sur 2 millones');
    expect(m.terceroId).toBe('t1');
    expect(m.tercero).toBe('Inmobiliaria Sur');
    expect(m.monto).toBe(2000000);
    expect(m.nombre.toLowerCase()).not.toContain('inmobiliaria');
    expect(leer('mercado en el exito 90 mil').terceroId).toBe('t2');
  });

  it('un tercero nuevo se toma tras el conector si va con mayúscula', () => {
    const m = leer('pauta 300 mil a Agencia Colibrí');
    expect(m.tercero).toBe('Agencia Colibrí');
    expect(m.terceroId).toBe('');
    expect(m.nombre.toLowerCase()).toContain('pauta');
    expect(leer('venta de mercancía 400 mil', 'ingreso').tercero).toBe('');
  });

  it('propone la categoría de Empresa y respeta el tipo de la pantalla', () => {
    expect(leer('arriendo 2 millones').categoriaGasto).toBe('Renta');
    expect(leer('pago de nómina 5 millones').categoriaGasto).toBe('Nómina');
    expect(leer('algo raro 10 mil').categoriaGasto).toBe('Otro');
    expect(leer('me pagaron 3 millones').tipo).toBe('gasto');
    expect(leer('asesoría 3 millones', 'ingreso').tipo).toBe('ingreso');
  });
});
