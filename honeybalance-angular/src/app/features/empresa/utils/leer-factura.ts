export type MotivoFactura = 'ilegible' | 'no-factura' | 'nota-credito' | 'zip-sin-xml' | 'muy-grande';

export class ErrorFactura extends Error {
  constructor(readonly motivo: MotivoFactura) {
    super(motivo);
  }
}

export type AvisoFactura = 'impuestos-mixtos' | 'otra-moneda';

export interface FacturaLeida {
  numero: string;
  fecha: string;
  emisor: string;
  nit: string;
  cliente: string;
  nitCliente: string;
  moneda: string;
  /** Lo que se registra: la base cuando `tarifaIva` no es null, o el total a pagar cuando la factura no cabe en una sola tarifa. */
  monto: number;
  tarifaIva: number | null;
  total: number;
  avisos: AvisoFactura[];
}

export const NO_LEIDA: Record<MotivoFactura, string> = {
  ilegible: 'No se pudo leer el archivo. Usa el XML o el ZIP que llegó con la factura.',
  'no-factura': 'El archivo no es una factura electrónica de la DIAN.',
  'nota-credito': 'El archivo es una nota crédito, no una factura. Regístrala a mano.',
  'zip-sin-xml': 'El ZIP no trae el XML de la factura.',
  'muy-grande': 'El archivo pesa demasiado para ser una factura electrónica.',
};
export const REVISAR: Record<AvisoFactura, string> = {
  'impuestos-mixtos': 'La factura tiene varias tarifas o partes sin IVA: se puso el total a pagar, sin desglosar el impuesto.',
  'otra-moneda': 'La factura no está en pesos: revisa el monto antes de guardar.',
};

const PESO_MAXIMO = 5 * 1024 * 1024;
const IVA = '01';
const TARIFAS_DEL_FORMULARIO = [19, 5];

// Los archivos declaran los espacios de nombres cada uno a su manera: se busca por nombre local.
const hijos = (padre: Element, nombre: string): Element[] => Array.from(padre.children).filter((e) => e.localName === nombre);

function nodo(padre: Element | undefined, ...ruta: string[]): Element | undefined {
  let actual = padre;
  for (const nombre of ruta) actual = actual && hijos(actual, nombre)[0];
  return actual;
}

const texto = (padre: Element | undefined, ...ruta: string[]): string => nodo(padre, ...ruta)?.textContent?.trim() ?? '';
const numero = (padre: Element | undefined, ...ruta: string[]): number => Number(texto(padre, ...ruta)) || 0;

function raizDe(xml: string): Element {
  const documento = new DOMParser().parseFromString(xml.trim().replace(/^<\?xml[^>]*\?>\s*/, ''), 'application/xml');
  if (documento.getElementsByTagName('parsererror').length) throw new ErrorFactura('ilegible');
  return documento.documentElement;
}

/** Subtotales de IVA de un bloque (la cabecera o una línea): hay facturas con un TaxTotal por impuesto y otras con uno solo. */
function subtotalesIva(bloque: Element): { tarifa: number; base: number }[] {
  return hijos(bloque, 'TaxTotal')
    .flatMap((total) => hijos(total, 'TaxSubtotal'))
    .filter((s) => texto(s, 'TaxCategory', 'TaxScheme', 'ID') === IVA)
    .map((s) => ({ tarifa: numero(s, 'TaxCategory', 'Percent'), base: numero(s, 'TaxableAmount') }));
}

/** Lee una factura electrónica de la DIAN (UBL 2.1), suelta o dentro del contenedor que recibe el comprador. */
export function leerFacturaXml(xml: string): FacturaLeida {
  let raiz = raizDe(xml);
  if (raiz.localName === 'AttachedDocument') {
    const interior = texto(raiz, 'Attachment', 'ExternalReference', 'Description');
    if (!interior.startsWith('<')) throw new ErrorFactura('no-factura');
    raiz = raizDe(interior);
  }
  if (raiz.localName === 'CreditNote') throw new ErrorFactura('nota-credito');
  if (raiz.localName !== 'Invoice') throw new ErrorFactura('no-factura');

  const emisor = nodo(raiz, 'AccountingSupplierParty', 'Party');
  const cliente = nodo(raiz, 'AccountingCustomerParty', 'Party');
  const totales = nodo(raiz, 'LegalMonetaryTotal');
  const total = numero(totales, 'PayableAmount');
  const numeroFactura = texto(raiz, 'ID');
  if (!numeroFactura || !total) throw new ErrorFactura('no-factura');

  const avisos: AvisoFactura[] = [];
  const moneda = texto(raiz, 'DocumentCurrencyCode') || 'COP';
  if (moneda !== 'COP') avisos.push('otra-moneda');

  // Hay cabeceras que solo traen el valor del impuesto: la tarifa está entonces en las líneas.
  let iva = subtotalesIva(raiz);
  if (!iva.length) iva = hijos(raiz, 'InvoiceLine').flatMap(subtotalesIva);
  const tarifas = [...new Set(iva.filter((s) => s.tarifa > 0).map((s) => s.tarifa))];
  const base = numero(totales, 'LineExtensionAmount');

  // El formulario admite una sola tarifa sobre toda la base. Solo se desglosa si con ella da el total de la factura;
  // con varias tarifas, partes sin IVA, otros impuestos, descuentos o anticipos se registra el total a pagar.
  const cuadra = tarifas.length === 1 && TARIFAS_DEL_FORMULARIO.includes(tarifas[0]) && base > 0 && Math.abs(base * (1 + tarifas[0] / 100) - total) <= 1;
  if (!cuadra && tarifas.length) avisos.push('impuestos-mixtos');

  return {
    numero: numeroFactura,
    fecha: texto(raiz, 'IssueDate'),
    emisor: texto(emisor, 'PartyTaxScheme', 'RegistrationName') || texto(emisor, 'PartyName', 'Name'),
    nit: texto(emisor, 'PartyTaxScheme', 'CompanyID'),
    cliente: texto(cliente, 'PartyTaxScheme', 'RegistrationName') || texto(cliente, 'PartyName', 'Name'),
    nitCliente: texto(cliente, 'PartyTaxScheme', 'CompanyID'),
    moneda,
    monto: cuadra ? base : total,
    tarifaIva: cuadra ? tarifas[0] : null,
    total,
    avisos,
  };
}

/**
 * Saca el primer XML de un ZIP leyendo su directorio central.
 * ponytail: sin ZIP64 ni cifrado; el ZIP de una factura pesa unos pocos kB y trae un XML y un PDF.
 */
export async function xmlDeZip(datos: ArrayBuffer): Promise<string> {
  const vista = new DataView(datos);
  let fin = datos.byteLength - 22;
  while (fin >= 0 && vista.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new ErrorFactura('ilegible');

  let entrada = vista.getUint32(fin + 16, true);
  for (let i = vista.getUint16(fin + 10, true); i > 0; i--) {
    if (entrada + 46 > datos.byteLength || vista.getUint32(entrada, true) !== 0x02014b50) throw new ErrorFactura('ilegible');
    const largoNombre = vista.getUint16(entrada + 28, true);
    const nombre = new TextDecoder().decode(new Uint8Array(datos, entrada + 46, largoNombre));
    if (/\.xml$/i.test(nombre)) {
      const metodo = vista.getUint16(entrada + 10, true);
      const comprimido = vista.getUint32(entrada + 20, true);
      const local = vista.getUint32(entrada + 42, true);
      const inicio = local + 30 + vista.getUint16(local + 26, true) + vista.getUint16(local + 28, true);
      const bytes = new Uint8Array(datos, inicio, comprimido);
      if (metodo === 0) return new TextDecoder().decode(bytes);
      if (metodo !== 8) throw new ErrorFactura('ilegible');
      const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(flujo).text();
    }
    entrada += 46 + largoNombre + vista.getUint16(entrada + 30, true) + vista.getUint16(entrada + 32, true);
  }
  throw new ErrorFactura('zip-sin-xml');
}

/** Lee el XML o el ZIP de una factura electrónica sin sacarlo del dispositivo. */
export async function leerArchivoFactura(archivo: Blob): Promise<FacturaLeida> {
  if (archivo.size > PESO_MAXIMO) throw new ErrorFactura('muy-grande');
  const datos = await archivo.arrayBuffer();
  const esZip = new DataView(datos).byteLength > 4 && new DataView(datos).getUint32(0, true) === 0x04034b50;
  try {
    return leerFacturaXml(esZip ? await xmlDeZip(datos) : new TextDecoder().decode(datos));
  } catch (error) {
    throw error instanceof ErrorFactura ? error : new ErrorFactura('ilegible');
  }
}
