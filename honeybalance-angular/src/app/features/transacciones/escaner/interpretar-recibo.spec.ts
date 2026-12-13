import { interpretarQr, interpretarTexto, leerMonto, nombreDelGasto } from './interpretar-recibo';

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

describe('interpretarTexto con comprobantes de billeteras y bancos', () => {
  it('lee un envío de billetera: destinatario, monto y fecha, sin tomar el celular ni la referencia', () => {
    const r = interpretarTexto(
      [
        '10:16 56 87%', 'Nequi', 'Envío Realizado', '', 'Para', '', 'Maria Fernanda Lopez', '', '¿Cuánto?', '', '$ 25.000,00', '',
        'Número Nequi', '', '300 123 4567', '', 'Fecha', '', '12 de diciembre de 2026 a las 10:15 a.', '', 'm.', '',
        'Referencia', '', 'M12345678', '', '¿De dónde salió la plata?', '', 'Disponible', '',
        'Escanea este QR con Nequi para verificar tu envío',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Maria Fernanda Lopez');
    expect(r.total).toBe(25000);
    expect(r.fecha).toBe('2026-12-12');
    expect(r.categoria).toBeUndefined();
  });

  it('lee un pago en comercio hecho desde la billetera y sugiere categoría por el nombre del comercio', () => {
    const r = interpretarTexto(
      [
        '10:16 56 87%', 'Pago exitoso', 'Comercio', 'Panadería El Trigal', '¿Cuánto?', '$ 18.500,00', 'Fecha',
        '11 de diciembre de 2026 a las 07:42 p.', 'm.', 'Referencia', 'M87654321', '¿De dónde salió la plata?', 'Disponible',
        'Escanea este QR con Nequi para verificar tu envío', 'Listo',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Panadería El Trigal');
    expect(r.total).toBe(18500);
    expect(r.fecha).toBe('2026-12-11');
    expect(r.categoria).toBe('Alimentación');
  });

  it('conserva el nombre enmascarado del destinatario en un envío a banco', () => {
    const r = interpretarTexto(
      [
        'Nequi', 'Envío Realizado', 'Para', 'Car*** And*** Gom***', '¿Cuánto?', '$ 1.250.000,00', 'Banco', 'Bancolombia',
        'Número de cuenta', '*****6789', 'Fecha', '09 de diciembre de 2026 a las 02:47 p.', 'm.', 'Referencia', 'S9876543',
        '¿De dónde salió la plata?', 'Disponible',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Car*** And*** Gom***');
    expect(r.total).toBe(1250000);
    expect(r.fecha).toBe('2026-12-09');
  });

  it('con etiqueta y valor en la misma línea no toma el celular, el costo ni el saldo', () => {
    const r = interpretarTexto(
      [
        '10:16 56 87%', 'DaviPlata', 'Transacción exitosa', 'Pasó plata a otro DaviPlata', 'Valor $35.000',
        'Pasó plata a 310 555 1234', 'Nombre JUAN CARLOS PEREZ', 'Fecha y hora 10/12/2026 - 08:05 PM',
        'Número de aprobación 482913', 'Costo de la transacción $o', 'Saldo disponible $412.300',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Juan Carlos Perez');
    expect(r.total).toBe(35000);
    expect(r.fecha).toBe('2026-12-10');
  });

  it('lee una transferencia bancaria: el destino y no el origen, el valor y no el costo ni el número de comprobante', () => {
    const r = interpretarTexto(
      [
        '10:16 56 87%', '¡Transferencia exitosa!', 'Comprobante No. 0000048213', '12 dic 2026 - 10:15 a.m.', 'Producto origen',
        'Cuenta de Ahorros', 'Ahorros *4321', 'Producto destino', 'Laura Sofia Ramirez', 'Ahorros - Bancolombia *8765',
        'Valor enviado', '$ 150.000,00', 'Costo de la transferencia', '$ 0,00',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Laura Sofia Ramirez');
    expect(r.total).toBe(150000);
    expect(r.fecha).toBe('2026-12-12');
  });

  it('lee un pago con QR desde la app del banco', () => {
    const r = interpretarTexto(
      [
        '¡Pago exitoso!', 'Comprobante No. 0000091527', '08 dic 2026 - 01:32 p.m.', 'Pagaste', '$ 42.300,00', 'Comercio',
        'DROGUERIA SAN JORGE', 'Código QR', 'Pago con código QR', 'Producto origen', 'Ahorros *4321',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Drogueria San Jorge');
    expect(r.total).toBe(42300);
    expect(r.fecha).toBe('2026-12-08');
    expect(r.categoria).toBe('Salud');
  });

  it('lee un envío con llave: el monto aunque la moneda salga mal leída', () => {
    const r = interpretarTexto(
      [
        '10:16 56 87%', 'Enviar con llave', 'Resultado', 'Tu transacción fue ejecutada', 'exitosamente', 'Monto', 'cor 649.807,00',
        '14/11/2026 - 4:50 p. m. hs', 'Llave Bre-B:', 'carlos250Qbancorojo.com.co', 'Nombre:', 'WIL**** FLO*****',
        'Cuenta a debitar:', 'Cuentas de ahorros XXXXX-006',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.total).toBe(649807);
    expect(r.fecha).toBe('2026-11-14');
    expect(r.comercio).toBe('Wil**** Flo*****');
  });

  it('deja el destinatario vacío cuando el nombre sale dañado', () => {
    const r = interpretarTexto(
      ['Tu transacción fue ejecutada', 'exitosamente', 'Monto', 'cor 649.807,00', 'Nombre:', 'WI | Meioioio FLO*****', 'Cuenta a debitar:'].join('\n'),
      HOY,
    );

    expect(r.total).toBe(649807);
    expect(r.comercio).toBeUndefined();
  });

  it('en un pago PSE a dos columnas toma el valor del pago y no el CUS, la IP ni las referencias', () => {
    const r = interpretarTexto(
      [
        'Banco', 'Pago PSE', 'Resultado de su transacción', 'Estado Valor del pago', 'Aprobado $ 161.089,00',
        'Número de aprobación Motivo', '00282976 Pago factura servicios', 'Fecha del pago Referencia 1', '10/12/2026 186.85.240.8',
        'Hora del pago Referencia 2', '02:13 PM 145383', 'Número de producto origen Referencia 3', 'lalalala Factura diciembre',
        'Destino del pago Código único CUS', 'EMPRESAS PUBLICAS DE 1767282976', 'MEDELLIN',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.total).toBe(161089);
    expect(r.fecha).toBe('2026-12-10');
    expect(r.comercio).toBeUndefined();
  });

  it('lee un voucher digital de datáfono con montos en formato anglosajón', () => {
    const r = interpretarTexto(
      [
        'RESTAURANTE EL FOGON', 'CL 53 45 12 MEDELLIN', 'Terminal: OOOSQA00 C.Único: 010203040', '', 'DETALLES DE LA TRANSACCIÓN',
        'Fecha: 2026-12-06 - Hora: 13:46:42', 'AUT: 700311 - RRN: 000020', 'Id. de la transacción: 17880', 'No. recibo: 000009',
        'MASTERCARD', 'TIPO DE TARJETA: DB', 'TARJETA No: RRA', 'AID: A0000000041010', 'CRIPTOGRAMA: 8F2A11C09D3E7741', 'COMPRA',
        'Compra Neta: $68,067.00', 'IVA: $12,933.00', 'IAC: $0.00', '', 'Total: $81,000.00',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Restaurante El Fogon');
    expect(r.total).toBe(81000);
    expect(r.iva).toBe(12933);
    expect(r.fecha).toBe('2026-12-06');
    expect(r.categoria).toBe('Alimentación');
  });

  it('lee un voucher de papel: el comercio y no la red, el total y no el RRN, y la fecha con el mes primero', () => {
    const r = interpretarTexto(
      [
        'REDEBAN', 'FERRETERIA EL TORNILLO', 'CRA 15 4 78-33 BOGOTA', 'C.UNICO: 012345678 TER: ABC12345', 'DIC 07 2026 16:22:10',
        'COMPRA', 'VISA DEBITO ***X* 1234', 'RECIBO: 000356 RRN: 000123456789', 'APRO: 654321', 'COMPRA NETA $ 47.899', 'IVA S 9.101',
        'INC S 0', 'PROPINA S 0', 'TOTAL $ 57.000', '*** CLIENTE **+', 'APROBADO',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Ferreteria El Tornillo');
    expect(r.total).toBe(57000);
    expect(r.fecha).toBe('2026-12-07');
    expect(r.categoria).toBe('Casa / Renta');
  });

  it('un tiquete que menciona la billetera como medio de pago sigue siendo un tiquete', () => {
    const r = interpretarTexto(
      ['TIENDA DON PEPE', 'TIQUETE POS No. 12', 'GASEOSA $ 3.500', 'TOTAL $ 3.500', 'PAGO CON NEQUI', 'Nombre: CONSUMIDOR FINAL'].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Tiquete POS');
    expect(r.comercio).toBe('Tienda Don Pepe');
    expect(r.total).toBe(3500);
  });
});

// Textos tal como los devuelve el OCR con comprobantes de disposición real; el tabulador marca el hueco entre columnas.
describe('interpretarTexto con la disposición real de los comprobantes', () => {
  it('lee un envío a dos columnas con el nombre partido en dos líneas y propone el concepto delante del nombre', () => {
    const r = interpretarTexto(
      [
        '12:30\t56 87%', '<— — Detalle del movimiento\t?', '¡Envío exitoso!', '¿Cuánto?\t$70.000,00', 'Para\tAndrés Julián Pérez', '\tRodriguez',
        'Fecha\t05 de junio de 2026 alas 3:57 p.m.', 'Referencia\tM12345', 'Número Nequi\t322 890 0123', 'Conversación', 'Arriendo apto junio',
        '¿De dónde salió la plata?\tDisponible', '¿Algún problema con este movimiento?',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Andrés Julián Pérez Rodriguez');
    expect(r.total).toBe(70000);
    expect(r.fecha).toBe('2026-06-05');
    expect(r.concepto).toBe('Arriendo apto junio');
    expect(r.categoria).toBe('Casa / Renta');
    expect(nombreDelGasto(r)).toBe('Arriendo apto junio - Andrés Julián Pérez Rodriguez');
  });

  it('une el nombre partido usando la posición de las palabras que entrega el OCR', () => {
    const linea = (...palabras: [string, number, number][]) => ({
      text: palabras.map(p => p[0]).join(' '),
      words: palabras.map(([text, x0, x1]) => ({ text, bbox: { x0, x1, y0: 0, y1: 28 } })),
    });
    const lineas = [
      linea(['¡Envío', 257, 340], ['exitoso!', 352, 460]),
      linea(['¿Cuánto?', 54, 160], ['$70.000,00', 520, 664]),
      linea(['Para', 55, 105], ['Andrés', 420, 500], ['Julián', 510, 580], ['Pérez', 590, 664]),
      linea(['Rodriguez', 550, 664]),
      linea(['Fecha', 55, 120], ['05', 300, 325], ['de', 334, 356], ['junio', 365, 420], ['de', 429, 451], ['2026', 460, 510]),
    ];
    const r = interpretarTexto(lineas.map(l => l.text).join('\n'), HOY, lineas);

    expect(r.comercio).toBe('Andrés Julián Pérez Rodriguez');
    expect(r.total).toBe(70000);
  });

  it('en un comprobante con el valor debajo de la etiqueta toma el nombre y no el documento, el banco ni la cuenta', () => {
    const r = interpretarTexto(
      [
        '<— Comprobante', 'Movimiento hecho en:', '* NEQUI', 'Número de referencia', 'M1540171', 'O Envío a banco', 'Para', 'Colegio San Rafael',
        'Tipo de documento', 'Nt', 'Número de documento', '900123456', 'Banco', 'Bancolombia', 'Número\tde cuenta', '33200001234', '¿Cuánto?',
        '$ 165.000,00', 'Fecha', '24 de Agosto de 2026 alas 12:35 p. m.', '¿Preguntas? Ve al menú Movimientos en la', 'app Nequi y reporta un problema.',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Colegio San Rafael');
    expect(r.total).toBe(165000);
    expect(r.fecha).toBe('2026-08-24');
    expect(r.categoria).toBe('Educación');
    expect(nombreDelGasto(r)).toBe('Colegio San Rafael');
  });

  it('lee la miniatura ampliada de un comprobante sin título de envío', () => {
    const r = interpretarTexto(
      [
        '€ comprobante', 'Movimiento hecho en', 'Número de referencia', 'M198718', 'Para', 'Diego Parra', 'Número Negu', '3015551266', '¿Cuánto?',
        '$ 12.000,00', 'Fecha', '17 de agosto de 2026 a las 11:16 a. m.', '¿Preguntas? Ve al menú Movimientos en la', 'app Nequi y reporta un problema',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de transferencia');
    expect(r.comercio).toBe('Diego Parra');
    expect(r.total).toBe(12000);
    expect(r.fecha).toBe('2026-08-17');
  });

  it('lee un pago con QR: el nombre tras "Pago en", aunque llegue cortado, y la fecha con el año pegado', () => {
    const r = interpretarTexto(
      [
        '€ Detalle del movimiento 7? <', '(5) Y ¡Pago exitoso!', 'Na O)', '(0) Escanes este GR con Nequi para verificar tu pago al', 'instante!',
        'Pago en\tMaria Jose Giraldo Ar', '¿Cuánto?\t$ 12.500,00', 'Fecha\t08 de abril de2026a', '\tlas 01:10 p.m.', 'Referencia\tM9246408',
        '¿De dónde salió la plata?\tDisponible',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Maria Jose Giraldo Ar');
    expect(r.total).toBe(12500);
    expect(r.fecha).toBe('2026-04-08');
  });

  it('sugiere la categoría por el comercio en un pago y no toma la frase del QR como destinatario', () => {
    const r = interpretarTexto(
      ['¡Pago exitoso!', 'O) Escanea esta QR con Nequi para verificar tu', 'pago al instante!', 'Pagado en\tDrogueria La Rebaja', '¿Cuánto?\t$70.000,00'].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Drogueria La Rebaja');
    expect(r.categoria).toBe('Salud');
  });

  it('un retiro queda con un nombre legible', () => {
    const r = interpretarTexto(['¡Pago exitoso!', 'Retiro en\tCajero', '¿Cuánto?\t$ 150.000,00'].join('\n'), HOY);

    expect(r.comercio).toBe('Retiro en Cajero');
    expect(r.total).toBe(150000);
  });

  it('sin nombre en el comprobante propone el celular de destino en forma legible', () => {
    const r = interpretarTexto(
      [
        '¡Envío exitoso!', '¿Cuánto?\t$ 20.000,00', 'Número Nequi\t300 123 4567', 'Fecha\t01 de diciembre de 2026 a', '\tlas 6:30 p. m.',
        'Referencia\tM5566778', '¿De dónde salió la plata?\tDisponible',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBeUndefined();
    expect(r.destino).toBe('Nequi 300 123 4567');
    expect(nombreDelGasto(r)).toBe('Nequi 300 123 4567');
    expect(r.categoria).toBeUndefined();
  });

  it('en la app del banco, un destino que es solo un producto y un celular no se toma como nombre', () => {
    const r = interpretarTexto(
      [
        '¡Transferencia exitosa!', 'Comprobante No. VJTODUSTWM', '18 Nov 2026 - 06:14 p. m.', 'Tus transferencias a Nequi y cuentas Bancolombia no',
        'tienen costo.', 'A otros bancos te cuesta $7.300 + IVA cada una. Si tienes', 'Descubre tu plan', 'Datos de la transferencia',
        'Valor de la transferencia', '$ 30.000', 'Producto destino', 'Nequi', '3185554488', 'Producto origen', 'Cuenta de Ahorros', 'Ahorros *4802',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBeUndefined();
    expect(r.destino).toBe('Nequi 318 555 4488');
    expect(r.total).toBe(30000);
    expect(r.iva).toBeUndefined();
    expect(r.fecha).toBe('2026-11-18');
  });

  it('toma el nombre bajo "Producto destino" y no el titular que envía ni el producto de origen', () => {
    const r = interpretarTexto(
      [
        '= Banco', 'Sucursal Virtual', 'Viernes, 14 de agosto de 2026, 11:43 a.', 'Personas\tm.', 'Transferencias\tTALLERES UNIDOS S.A.S',
        '¡Transferencia exitosa!', 'Comprobante No. 0000004306', 'Datos de la transferencia', 'Valor de la transferencia', '$ 754.810,00',
        'Producto destino', 'RICARDO MENDOZA', '108 - 024797 - 95', 'Ahorros', 'Producto origen', 'Cuenta de Ahorros', '*4802', 'Ahorros',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Ricardo Mendoza');
    expect(r.total).toBe(754810);
    expect(r.fecha).toBe('2026-08-14');
  });

  it('en un envío con llave, "Enviaste" trae el nombre y la entidad no lo reemplaza', () => {
    const r = interpretarTexto(
      [
        'Transferencia exitosa', 'Bre-B', 'Comprobante', '472363078509818463290067797512251', '19 de noviembre del 2026 - 4:23 p. m.',
        'Valor de la transferencia', '$30.000,00', 'Enviaste\tOMAR NIETO', 'A la llave\t3185554488', 'Entidad\tNEQUI',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Omar Nieto');
    expect(r.total).toBe(30000);
    expect(r.fecha).toBe('2026-11-19');
  });

  it('salta el tipo de llave y la llave hasta llegar al nombre', () => {
    const r = interpretarTexto(
      [
        'Transferencia exitosa', '20 de junio 2026 - 07:17 p.m.', '¿Cuánto transferiste?', 'Valor de la transferencia', '$500,000.00',
        '¿A quién le transferiste?', 'Alfanumérico', 'GDAVI3192651234', 'MARIA CAMILA TORRES RUIZ', 'Cuenta origen', 'Ahorros ****4455',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Maria Camila Torres Ruiz');
    expect(r.total).toBe(500000);
  });

  it('distingue el nombre del destino del nombre del origen', () => {
    const r = interpretarTexto(
      [
        'Comprobante de transferencia', '20 MAYO 2026 - 18:17:56', 'Valor\tTipo de transferencia', '$ 400.000,00\tPSE', 'Mm Origen', 'Nombre',
        'Santiago Vargas Molina\tBanco', 'M Destino', 'Nombre', 'Camila Restrepo', 'Banco', 'Bancolombia -Cta. Ahorros',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBe('Camila Restrepo');
    expect(r.total).toBe(400000);
    expect(r.fecha).toBe('2026-05-20');
  });

  it('en una rejilla de dos columnas empareja cada etiqueta con el valor de debajo y junta el concepto de varias líneas', () => {
    const r = interpretarTexto(
      [
        'Comprobante en línea\t10 de julio de 2026', 'Pago PSE', 'Pago exitoso', 'CUS 1599911237', 'Comercio\tReferencia 1',
        'Inmobiliaria El Poblado S.A.\t1299', 'Fecha\tReferencia 2', '10/07/2026 09:14:02\tce', 'Número de factura\tReferencia 3', '778812\t1020304050',
        'Descripción del pago\tValor del Pago', 'CANON DE ARRENDAMIENTO\t$ 1,450,000.00 COP', 'JULIO 30 DIAS 1299 CR 20 N 669', 'BRR COMUNEROS',
        'Número de comprobante\tCosto de la transacción', 'TR26071008593292\t$ o COP', 'Producto origen', 'Ahorros - Banco **** 5277',
      ].join('\n'),
      HOY,
    );

    expect(r.tipoDocumento).toBe('Comprobante de pago');
    expect(r.comercio).toBe('Inmobiliaria El Poblado S.A.');
    expect(r.total).toBe(1450000);
    expect(r.fecha).toBe('2026-07-10');
    expect(r.concepto).toBe('Canon De Arrendamiento Julio 30 Dias 1299 Cr 20 N 669 Brr');
    expect(r.categoria).toBe('Casa / Renta');
    expect(nombreDelGasto(r)).toBe('Inmobiliaria El Poblado S.A.');
  });

  it('la leyenda VIGILADO del pie no se pega al concepto', () => {
    const r = interpretarTexto(
      [
        'Transferencia a productos Bancolombia', 'Transacción exitosa', 'Comprobante No. 5510', 'Valor\tCosto', 'COP $ 1.718.000,00\tCOP $ 0,00',
        'Información de referencia', 'Nomina Mayo 2025', 'VIGILADO\tDirección IP 177.93.39.6',
      ].join('\n'),
      HOY,
    );

    expect(r.concepto).toBe('Nomina Mayo 2025');
    expect(r.total).toBe(1718000);
  });

  it('cuando solo hay banco de destino lo dice como transferencia, y el motivo corto pasa a ser el nombre del gasto', () => {
    const r = interpretarTexto(
      [
        'Pasar plata', 'Y Transacción exitosa', 'DaviPlata ******0687', 'Fecha y hora: 22/11/2026 - 03:08 pm', 'N* autorización: 004916', 'Valor',
        '$391.602', 'Pasó plata a', 'Ahorros Davivienda', 'Número de cuenta', 'ADE IA', 'Motivo', 'mercado semana',
      ].join('\n'),
      HOY,
    );

    expect(r.comercio).toBeUndefined();
    expect(r.destino).toBe('Transferencia a Davivienda');
    expect(r.concepto).toBe('Mercado semana');
    expect(r.total).toBe(391602);
    expect(r.categoria).toBe('Alimentación');
    expect(nombreDelGasto(r)).toBe('Mercado semana');
  });

  it('lee el monto que va encima de su etiqueta y la nota como concepto', () => {
    const r = interpretarTexto(
      [
        'Transferencia exitosa', 'Comprobante No. 946075', '28 abr 2026', '$ 3.000,00', 'Valor de la transferencia', 'Destino:\tBANCO DE BOGOTA Cuenta de',
        '\tAhorros 0000000993091234', 'Cuenta de origen:\tCuenta de Ahorros ***+7788', 'Nota:\tPapeleria Skyline S.A.S', 'Canal:\tBanca Movil',
      ].join('\n'),
      HOY,
    );

    expect(r.total).toBe(3000);
    expect(r.comercio).toBeUndefined();
    expect(r.destino).toBe('Transferencia a Banco de Bogotá');
    expect(r.concepto).toBe('Papeleria Skyline S.A.S');
  });

  it('toma el nombre de una frase con el monto en medio', () => {
    const r = interpretarTexto(['Envío exitoso', 'Enviaste $ 25.000 a María López', '12/12/2026'].join('\n'), HOY);

    expect(r.comercio).toBe('María López');
    expect(r.total).toBe(25000);
  });

  it('una lista de movimientos no es un comprobante: no propone ningún gasto', () => {
    const r = interpretarTexto(
      [
        'Movimientos', 'Busca', 'Ajuste por envio errado', 'o 20260715\t-$ 60.000,00', 'LUISA FERNANDA ROJAS', 'O\t$ 30.000,00', 'Miércoles',
        'Tienda La Esquina', 'O Pago\t-$ 8.500,00', '9 De Julio De 2026', 'Inicio\tMovimientos\tServicios',
      ].join('\n'),
      HOY,
    );

    expect(r).toEqual({ tipoDocumento: 'Lista de movimientos' });
    expect(nombreDelGasto(r)).toBe('');
  });

  it('reconoce comercios colombianos comunes para la categoría', () => {
    const categoria = (comercio: string) => interpretarTexto(`¡Pago exitoso!\nPago en\t${comercio}\n¿Cuánto?\t$ 10.000,00`, HOY).categoria;

    expect(categoria('Tiendas D1 Calle 80')).toBe('Alimentación');
    expect(categoria('Rappi Colombia')).toBe('Alimentación');
    expect(categoria('Uber Bv')).toBe('Transporte');
    expect(categoria('Eds Biomax La 30')).toBe('Transporte');
    expect(categoria('Farmatodo Chapinero')).toBe('Salud');
    expect(categoria('Claro Colombia')).toBe('Suscripciones');
    expect(categoria('Netflix')).toBe('Suscripciones');
    expect(categoria('Mercado Pago')).toBeUndefined();
    expect(categoria('Juan Pablo Arango')).toBeUndefined();
  });

  it('un nombre que empieza como una etiqueta sigue siendo un nombre', () => {
    const r = interpretarTexto(['Envío Realizado', 'Para', 'Horacio Total Pérez', '¿Cuánto?', '$ 5.000,00'].join('\n'), HOY);

    expect(r.comercio).toBe('Horacio Total Pérez');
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
