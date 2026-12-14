import { ErrorFactura, leerArchivoFactura, leerFacturaXml } from './leer-factura';

const NS = 'xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"';
const subtotal = (base: number, valor: number, tarifa: number, impuesto = '01') =>
  `<cac:TaxSubtotal><cbc:TaxableAmount currencyID="COP">${base}</cbc:TaxableAmount><cbc:TaxAmount currencyID="COP">${valor}</cbc:TaxAmount><cac:TaxCategory><cbc:Percent>${tarifa}.00</cbc:Percent><cac:TaxScheme><cbc:ID>${impuesto}</cbc:ID></cac:TaxScheme></cac:TaxCategory></cac:TaxSubtotal>`;

function factura(impuestos: string, base: number, total: number, moneda = 'COP'): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice ${NS}>
  <cbc:ID>FE1001</cbc:ID>
  <cbc:IssueDate>2026-11-20</cbc:IssueDate>
  <cbc:DocumentCurrencyCode>${moneda}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party>
    <cac:PartyName><cbc:Name>La Tienda</cbc:Name></cac:PartyName>
    <cac:PartyTaxScheme><cbc:RegistrationName>Papelería Ficticia S.A.S.</cbc:RegistrationName><cbc:CompanyID schemeID="1" schemeName="31">900000001</cbc:CompanyID></cac:PartyTaxScheme>
  </cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party>
    <cac:PartyTaxScheme><cbc:RegistrationName>Cliente Ficticio Ltda.</cbc:RegistrationName><cbc:CompanyID schemeID="3" schemeName="31">900000002</cbc:CompanyID></cac:PartyTaxScheme>
  </cac:Party></cac:AccountingCustomerParty>
  ${impuestos}
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="COP">${base}</cbc:LineExtensionAmount><cbc:PayableAmount currencyID="COP">${total}</cbc:PayableAmount></cac:LegalMonetaryTotal>
</Invoice>`;
}

const SIMPLE = factura(`<cac:TaxTotal><cbc:TaxAmount>19000</cbc:TaxAmount>${subtotal(100000, 19000, 19)}</cac:TaxTotal>`, 100000, 119000);
const contenedor = (interior: string) =>
  `<?xml version="1.0"?><AttachedDocument xmlns="urn:oasis:names:specification:ubl:schema:xsd:AttachedDocument-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:ID>AD1</cbc:ID><cac:Attachment><cac:ExternalReference><cbc:Description><![CDATA[${interior} ]]></cbc:Description></cac:ExternalReference></cac:Attachment></AttachedDocument>`;

/** ZIP mínimo de una entrada, guardada o comprimida, como el que llega al correo. */
async function zip(nombre: string, contenido: string, comprimir: boolean): Promise<Blob> {
  const crudo = new TextEncoder().encode(contenido);
  const datos = comprimir ? new Uint8Array(await new Response(new Blob([crudo]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) : crudo;
  const n = new TextEncoder().encode(nombre);
  const local = new DataView(new ArrayBuffer(30));
  local.setUint32(0, 0x04034b50, true);
  local.setUint16(8, comprimir ? 8 : 0, true);
  local.setUint32(18, datos.length, true);
  local.setUint16(26, n.length, true);
  const central = new DataView(new ArrayBuffer(46));
  central.setUint32(0, 0x02014b50, true);
  central.setUint16(10, comprimir ? 8 : 0, true);
  central.setUint32(20, datos.length, true);
  central.setUint16(28, n.length, true);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(10, 1, true);
  fin.setUint32(16, 30 + n.length + datos.length, true);
  return new Blob([local, n, datos, central, n, fin]);
}

const motivo = (accion: () => unknown) => {
  try {
    accion();
  } catch (error) {
    return (error as ErrorFactura).motivo;
  }
  return 'sin error';
};

describe('leerFacturaXml', () => {
  it('con una sola tarifa que cuadra con el total registra la base y el IVA', () => {
    expect(leerFacturaXml(SIMPLE)).toEqual({
      numero: 'FE1001', fecha: '2026-11-20', emisor: 'Papelería Ficticia S.A.S.', nit: '900000001', cliente: 'Cliente Ficticio Ltda.', nitCliente: '900000002', moneda: 'COP',
      monto: 100000, tarifaIva: 19, total: 119000, avisos: [],
    });
  });

  it('con dos tarifas registra el total a pagar y avisa', () => {
    const f = leerFacturaXml(factura(`<cac:TaxTotal>${subtotal(100000, 19000, 19)}${subtotal(50000, 2500, 5)}</cac:TaxTotal>`, 150000, 171500));
    expect([f.monto, f.tarifaIva, f.avisos]).toEqual([171500, null, ['impuestos-mixtos']]);
  });

  it('con una parte gravada y otra excluida no inventa IVA sobre todo', () => {
    const f = leerFacturaXml(factura(`<cac:TaxTotal>${subtotal(100000, 19000, 19)}</cac:TaxTotal>`, 180000, 199000));
    expect([f.monto, f.tarifaIva, f.avisos]).toEqual([199000, null, ['impuestos-mixtos']]);
  });

  it('sin IVA (o solo con impuesto al consumo) registra el total sin avisos de IVA', () => {
    expect(leerFacturaXml(factura('', 80000, 80000)).tarifaIva).toBeNull();
    const inc = leerFacturaXml(factura(`<cac:TaxTotal>${subtotal(100000, 8000, 8, '04')}</cac:TaxTotal>`, 100000, 108000));
    expect([inc.monto, inc.tarifaIva, inc.avisos]).toEqual([108000, null, []]);
  });

  it('toma la tarifa de las líneas cuando la cabecera solo trae el valor', () => {
    const lineas = `<cac:TaxTotal><cbc:TaxAmount>19000</cbc:TaxAmount></cac:TaxTotal><cac:InvoiceLine><cac:TaxTotal>${subtotal(100000, 19000, 19)}</cac:TaxTotal></cac:InvoiceLine>`;
    expect(leerFacturaXml(factura(lineas, 100000, 119000)).tarifaIva).toBe(19);
  });

  it('avisa cuando la factura está en otra moneda', () => {
    expect(leerFacturaXml(factura('', 100, 100, 'USD')).avisos).toEqual(['otra-moneda']);
  });

  it('abre el contenedor que recibe el comprador', () => {
    expect(leerFacturaXml(contenedor(SIMPLE)).numero).toBe('FE1001');
  });

  it('rechaza lo que no es una factura de venta', () => {
    expect(motivo(() => leerFacturaXml('<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"/>'))).toBe('nota-credito');
    expect(motivo(() => leerFacturaXml(contenedor('<CreditNote xmlns="urn:x"/>')))).toBe('nota-credito');
    expect(motivo(() => leerFacturaXml(contenedor('<Invoice>contenido simplificado</Invoice>')))).toBe('no-factura');
    expect(motivo(() => leerFacturaXml('<html><body>hola</body></html>'))).toBe('no-factura');
    expect(motivo(() => leerFacturaXml('esto no es xml <<<'))).toBe('ilegible');
  });
});

describe('leerArchivoFactura', () => {
  it('lee el XML suelto y el ZIP, guardado o comprimido', async () => {
    expect((await leerArchivoFactura(new Blob([SIMPLE]))).total).toBe(119000);
    expect((await leerArchivoFactura(await zip('ad09000001.xml', contenedor(SIMPLE), false))).numero).toBe('FE1001');
    expect((await leerArchivoFactura(await zip('ad09000001.XML', contenedor(SIMPLE), true))).emisor).toBe('Papelería Ficticia S.A.S.');
  });

  it('dice por qué no pudo leer un archivo', async () => {
    const falla = (archivo: Blob) => leerArchivoFactura(archivo).then(() => 'sin error', (e: ErrorFactura) => e.motivo);
    expect(await falla(await zip('factura.pdf', 'pdf', false))).toBe('zip-sin-xml');
    expect(await falla(new Blob([new Uint8Array([0x50, 0x4b, 3, 4, 9, 9, 9, 9])]))).toBe('ilegible');
    expect(await falla(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)]))).toBe('muy-grande');
  });
});
