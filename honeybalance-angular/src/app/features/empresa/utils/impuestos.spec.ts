import { Gasto, Tercero } from '../models/empresa.models';
import {
  IMPUESTOS_VACIO, camposTributarios, documentoDe, formularioDe, tieneImpuestos, totalRetenciones,
} from './impuestos';

describe('impuestos (utilidades del formulario)', () => {
  const gasto: Gasto = { id: 'g1', fecha: '2026-12-01', proveedor: 'P', concepto: 'C', monto: 500, categoria: 'Otro', cuentaId: '' };

  it('un registro como los de antes no tiene impuestos, aunque el servidor devuelva base y clase no_aplica', () => {
    expect(tieneImpuestos(gasto)).toBeFalse();
    expect(tieneImpuestos({ ...gasto, base: 500, claseIva: 'no_aplica', tarifaIva: 0, iva: 0, aplicaReteIva: false })).toBeFalse();
  });

  it('tiene impuestos si trae tercero, IVA, concepto de retención, reteIVA o reteICA', () => {
    expect(tieneImpuestos({ ...gasto, terceroId: 't1' })).toBeTrue();
    expect(tieneImpuestos({ ...gasto, claseIva: 'exento' })).toBeTrue();
    expect(tieneImpuestos({ ...gasto, conceptoRetencion: 'servicios' })).toBeTrue();
    expect(tieneImpuestos({ ...gasto, aplicaReteIva: true })).toBeTrue();
    expect(tieneImpuestos({ ...gasto, tarifaReteIcaPorMil: 9.66 })).toBeTrue();
  });

  it('con el bloque cerrado no deja ningún campo tributario, ni los que traía el registro', () => {
    const campos = camposTributarios({ ...IMPUESTOS_VACIO, base: 1000, claseIva: 'gravado', tarifaIva: 19 });

    expect(Object.keys(campos).sort()).toEqual(
      ['aplicaReteIva', 'base', 'claseIva', 'conceptoRetencion', 'tarifaIva', 'tarifaReteIcaPorMil', 'terceroId'],
    );
    expect(Object.values(campos).every(v => v === undefined)).toBeTrue();
  });

  it('con el bloque abierto pasa lo que eligió el usuario y solo envía tarifa de IVA si es gravado', () => {
    const abierto = { ...IMPUESTOS_VACIO, abierto: true, terceroId: 't1', base: 1_000_000, conceptoRetencion: 'servicios', aplicaReteIva: true, tarifaReteIcaPorMil: 9.66 };

    expect(camposTributarios({ ...abierto, claseIva: 'gravado', tarifaIva: 19 })).toEqual({
      terceroId: 't1', base: 1_000_000, claseIva: 'gravado', tarifaIva: 19,
      conceptoRetencion: 'servicios', aplicaReteIva: true, tarifaReteIcaPorMil: 9.66,
    });
    expect(camposTributarios({ ...abierto, claseIva: 'exento', tarifaIva: 19 }).tarifaIva).toBeUndefined();
  });

  it('abierto pero sin base solo conserva el tercero', () => {
    const campos = camposTributarios({ ...IMPUESTOS_VACIO, abierto: true, terceroId: 't1', claseIva: 'gravado', tarifaIva: 19 });

    expect(campos.terceroId).toBe('t1');
    expect(campos.base).toBeUndefined();
    expect(campos.claseIva).toBeUndefined();
  });

  it('al editar abre el bloque solo si el registro tiene impuestos y lo llena con sus valores', () => {
    expect(formularioDe(gasto)).toEqual(IMPUESTOS_VACIO);
    expect(formularioDe({ ...gasto, base: 500, claseIva: 'no_aplica' }).abierto).toBeFalse();

    const form = formularioDe({
      ...gasto, terceroId: 't1', base: 1_000_000, claseIva: 'gravado', tarifaIva: 5, iva: 50_000,
      conceptoRetencion: 'compras', aplicaReteIva: true, tarifaReteIcaPorMil: 4.14,
    });
    expect(form).toEqual({
      abierto: true, terceroId: 't1', base: 1_000_000, claseIva: 'gravado', tarifaIva: 5,
      conceptoRetencion: 'compras', aplicaReteIva: true, tarifaReteIcaPorMil: 4.14,
    });
  });

  it('suma las retenciones que devolvió el servidor y tolera que falten', () => {
    expect(totalRetenciones(gasto)).toBe(0);
    expect(totalRetenciones({ ...gasto, reteFuente: 40_000, reteIva: 28_500, reteIca: 9_660 })).toBe(78_160);
  });

  it('muestra el documento con su tipo y el dígito de verificación cuando lo hay', () => {
    const tercero = { tipoDocumento: '31', numeroDocumento: '800197268', digitoVerificacion: 4 } as Tercero;

    expect(documentoDe(tercero)).toBe('NIT 800197268-4');
    expect(documentoDe({ ...tercero, tipoDocumento: '13', numeroDocumento: '1020304050', digitoVerificacion: undefined })).toBe('CC 1020304050');
    expect(documentoDe({ ...tercero, tipoDocumento: '99', digitoVerificacion: null })).toBe('99 800197268');
  });
});
