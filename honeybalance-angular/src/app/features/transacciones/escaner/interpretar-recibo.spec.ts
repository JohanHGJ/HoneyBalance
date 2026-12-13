import { interpretarQr, interpretarTexto, leerMonto } from './interpretar-recibo';

const HOY = '2026-12-12';

describe('leerMonto', () => {
  it('entiende el formato colombiano, el anglosajón y los montos sin separador', () => {
    expect(leerMonto('$ 12.500')).toBe(12500);
    expect(leerMonto('1.234.567,89')).toBe(1234567.89);
    expect(leerMonto('12,500.00')).toBe(12500);
    expect(leerMonto('45,90')).toBe(45.9);
    expect(leerMonto('8500')).toBe(8500);
    expect(leerMonto('abc')).toBeNull();
  });
});

describe('interpretarTexto', () => {
  it('lee un tiquete de supermercado: comercio, NIT, fecha, total, IVA y categoría', () => {
    const r = interpretarTexto(
      [
        'ALMACENES EXITO S.A.',
        'NIT 890.900.608-9',
        'EXITO CALLE 80',
        'Fecha: 05/12/2026 Hora: 18:42',
        'DOCUMENTO EQUIVALENTE ELECTRONICO TIQUETE POS No. E123 4567',
        'LECHE ENTERA 1L        4.200',
        'PAN TAJADO             6.800',
        'ARROZ 500G             3.500',
        'SUBTOTAL              14.500',
        'IVA 19%                  665',
        'TOTAL A PAGAR         15.165',
        'EFECTIVO              20.000',
        'CAMBIO                 4.835',
        'ARTICULOS: 3',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Almacenes Exito S.A.');
    expect(r.nit).toBe('890900608-9');
    expect(r.fecha).toBe('2026-12-05');
    expect(r.total).toBe(15165);
    expect(r.iva).toBe(665);
    expect(r.tipoDocumento).toBe('Tiquete POS');
    expect(r.categoria).toBe('Alimentación');
  });

  it('prefiere el total con propina al subtotal y toma el monto de la línea siguiente', () => {
    const r = interpretarTexto(
      [
        'Restaurante La Brasa Roja',
        'N.I.T: 800123456 - 1',
        '2026-11-30',
        'SUB TOTAL $ 82.000,00',
        'IMPOCONSUMO 8% $ 6.560,00',
        'PROPINA VOLUNTARIA $ 8.200,00',
        'TOTAL',
        '$ 96.760,00',
        'TARJETA ****1234',
      ].join('\n'),
      HOY,
    );

    expect(r.total).toBe(96760);
    expect(r.fecha).toBe('2026-11-30');
    expect(r.nit).toBe('800123456-1');
    expect(r.categoria).toBe('Alimentación');
  });

  it('reconoce una factura electrónica de combustible con fecha en palabras', () => {
    const r = interpretarTexto(
      [
        'ESTACION DE SERVICIO TERPEL LA 68',
        'NIT: 830095213-0',
        'FACTURA ELECTRONICA DE VENTA FE-88213',
        'Fecha de emisión: 3 de diciembre de 2026',
        'GASOLINA CORRIENTE 5.2 GL',
        'VALOR TOTAL: $85.000',
        'CUFE: 9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Factura electrónica');
    expect(r.total).toBe(85000);
    expect(r.fecha).toBe('2026-12-03');
    expect(r.categoria).toBe('Transporte');
  });

  it('no confunde teléfonos, NIT ni autorizaciones con el total y descarta fechas futuras', () => {
    const r = interpretarTexto(
      [
        'DROGUERIA LA ECONOMIA',
        'NIT 900555444-2 TEL 3105556677',
        'RES DIAN 18764000001234 DE 01/01/2031',
        'ACETAMINOFEN X10 $ 3.500',
        'ALCOHOL $ 4.900',
        'TOTAL ARTICULOS 2',
        'TOTAL $ 8.400',
      ].join('\n'),
      HOY,
    );

    expect(r.total).toBe(8400);
    expect(r.nit).toBe('900555444-2');
    expect(r.fecha).toBeUndefined();
    expect(r.categoria).toBe('Salud');
  });

  it('sin una línea de total no adivina el monto', () => {
    expect(interpretarTexto('TIENDA DON PEPE\nGASEOSA $ 3.500\nPAPAS $ 2.000', HOY).total).toBeUndefined();
  });

  it('descarta un total menor que el subtotal: es una lectura dañada', () => {
    expect(interpretarTexto('TIENDA DON PEPE\nSUBTOTAL 14.500\nTOTAL A PAGAR 15: 1605', HOY).total).toBeUndefined();
  });

  it('con texto ilegible no inventa datos', () => {
    const r = interpretarTexto('~~ ..\n|| -- \n', HOY);

    expect(r.total).toBeUndefined();
    expect(r.comercio).toBeUndefined();
    expect(r.fecha).toBeUndefined();
    expect(r.categoria).toBeUndefined();
  });
});

describe('interpretarQr', () => {
  it('lee los campos de una factura electrónica', () => {
    const r = interpretarQr(
      [
        'NumFac: FE88213',
        'FecFac: 2026-12-03',
        'HorFac: 10:53:10-05:00',
        'NitFac: 830095213',
        'DocAdq: 1020304050',
        'ValFac: 71428.57',
        'ValIva: 13571.43',
        'ValOtroIm: 0.00',
        'ValTolFac: 85000.00',
        'CUFE: 9f8e7d6c5b4a',
        'QRCode: https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=9f8e7d6c5b4a',
      ].join('\n'),
    );

    expect(r).toEqual(jasmine.objectContaining({
      tipoDocumento: 'Factura electrónica', nit: '830095213', fecha: '2026-12-03', total: 85000, iva: 13571.43,
    }));
  });

  it('un QR que solo trae el enlace de la DIAN identifica el documento sin inventar valores', () => {
    const r = interpretarQr('https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey=abc123');

    expect(r?.tipoDocumento).toBe('Factura electrónica');
    expect(r?.total).toBeUndefined();
  });

  it('ignora un QR que no es de una factura', () => {
    expect(interpretarQr('https://example.com/menu')).toBeNull();
    expect(interpretarQr('WIFI:S:red;T:WPA;P:clave;;')).toBeNull();
  });
});
