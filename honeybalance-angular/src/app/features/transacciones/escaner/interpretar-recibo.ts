export interface ReciboLeido {
  tipoDocumento: string;
  comercio?: string;
  nit?: string;
  fecha?: string;
  total?: number;
  iva?: number;
  categoria?: string;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const PALABRAS_CATEGORIA: [string, string[]][] = [
  ['Alimentación', ['restaurante', 'supermercado', 'exito', 'carulla', 'jumbo', 'olimpica', 'd1', 'ara', 'mercado', 'panaderia', 'cafe', 'cafeteria', 'pollo', 'pizza', 'hamburgues', 'asadero', 'fruver', 'carnes', 'almuerzo']],
  ['Transporte', ['gasolina', 'combustible', 'acpm', 'estacion de servicio', 'terpel', 'primax', 'texaco', 'peaje', 'parqueadero', 'taxi', 'uber', 'didi', 'transmilenio', 'pasaje']],
  ['Salud', ['drogueria', 'farmacia', 'cruz verde', 'clinica', 'hospital', 'eps', 'medic', 'laboratorio', 'optica', 'odontolog']],
  ['Casa / Renta', ['arriendo', 'arrendamiento', 'administracion', 'acueducto', 'energia', 'gas natural', 'vanti', 'enel', 'epm', 'homecenter', 'ferreteria']],
  ['Ropa', ['ropa', 'calzado', 'zapatos', 'boutique', 'moda', 'zara', 'jeans']],
  ['Educación', ['universidad', 'colegio', 'matricula', 'libreria', 'papeleria', 'curso']],
  ['Entretenimiento', ['cine', 'cinemark', 'teatro', 'bar', 'discoteca', 'boleta', 'juegos']],
  ['Suscripciones', ['netflix', 'spotify', 'claro', 'movistar', 'tigo', 'internet', 'suscripcion', 'plan pospago']],
];

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Frases propias de los comprobantes de billeteras y bancos. El nombre de la billetera no basta: un tiquete puede mencionarla como medio de pago.
const BILLETERA = /envio realizado|(pago|transferencia|transaccion) exitos[ao]|ejecutada\s+exitosamente|comprobante no\b|pago pse|codigo unico cus|llave bre|producto (origen|destino)|de donde salio la plata/;
const TRANSFERENCIA = /envio realizado|transferencia|paso plata|pasaste plata|llave bre|producto destino/;
const DATAFONO = /\brrn\b|redeban|credibanco/;
const ETIQUETA_MONTO = /(?:^|\s)¿?(?:cuanto\s*\??|valor|monto|pagaste|enviaste|transferiste)(?=[\s:]|$)\s*:?\s*(.*)$/;
const ETIQUETA_DESTINO = /^(?:para|enviado a|enviaste a|pagaste a|comercio|negocio|destinatario|beneficiario|nombre|producto destino)\s*:?\s*(.*)$/;

/** Acepta "12.500", "1.234.567,89", "12,500.00" y "45,90". */
export function leerMonto(texto: string): number | null {
  const s = texto.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (!/\d/.test(s)) return null;
  const punto = s.lastIndexOf('.');
  const coma = s.lastIndexOf(',');
  let entero = s;
  let decimal = '';
  if (punto >= 0 && coma >= 0) {
    // Con los dos separadores, el último es el decimal.
    const corte = Math.max(punto, coma);
    entero = s.slice(0, corte);
    decimal = s.slice(corte + 1);
  } else if (punto >= 0 || coma >= 0) {
    const grupos = s.split(/[.,]/);
    // Un solo tipo de separador es de miles cuando todos los grupos siguientes tienen tres cifras.
    if (!grupos.slice(1).every(g => g.length === 3)) {
      decimal = grupos.pop() ?? '';
      entero = grupos.join('');
    }
  }
  const n = Number(entero.replace(/[.,]/g, '') + (decimal ? '.' + decimal : ''));
  return Number.isFinite(n) ? n : null;
}

function montosDe(linea: string): number[] {
  return (linea.replace(/\d+([.,]\d+)?\s*%/g, ' ').match(/\d[\d.,]*/g) ?? [])
    .map(leerMonto)
    .filter((n): n is number => n !== null);
}

const iso = (a: number, m: number, d: number) =>
  `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

function fechaDe(texto: string, hoy: string): string | undefined {
  const candidatas: [number, string][] = [];
  const agregar = (pos: number, a: number, m: number, d: number) => {
    const fecha = new Date(Date.UTC(a, m - 1, d));
    if (fecha.getUTCFullYear() !== a || fecha.getUTCMonth() !== m - 1 || fecha.getUTCDate() !== d) return;
    candidatas.push([pos, iso(a, m, d)]);
  };
  for (const m of texto.matchAll(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) agregar(m.index, +m[1], +m[2], +m[3]);
  for (const m of texto.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/g)) {
    agregar(m.index, m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  }
  const conMes = new RegExp(`\\b(\\d{1,2})\\s*(?:de\\s+)?(${MESES.join('|')})[a-z]*\\.?\\s*(?:del?\\s+)?(\\d{4})\\b`, 'g');
  for (const m of sinTildes(texto).matchAll(conMes)) agregar(m.index, +m[3], MESES.indexOf(m[2]) + 1, +m[1]);
  const mesPrimero = new RegExp(`\\b(${MESES.join('|')})[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(?:del?\\s+)?(\\d{4})\\b`, 'g');
  for (const m of sinTildes(texto).matchAll(mesPrimero)) agregar(m.index, +m[3], MESES.indexOf(m[1]) + 1, +m[2]);

  // Una fecha posterior a hoy es un vencimiento o una resolución, no la fecha de la compra.
  return candidatas
    .sort((a, b) => a[0] - b[0])
    .map(c => c[1])
    .find(f => f >= '2000-01-01' && f <= hoy);
}

function totalDe(lineas: string[]): number | undefined {
  const montos: number[] = [];
  let subtotal = 0;
  lineas.forEach((linea, i) => {
    const l = sinTildes(linea);
    if (/sub\s*-?\s*total/.test(l)) subtotal = Math.max(subtotal, ...montosDe(linea));
    if (!/\btotal\b/.test(l) || /sub\s*-?\s*total/.test(l)) return;
    if (/total\s+(de\s+)?(iva|impuesto|art|item|unid|producto|descuento|ahorro|punto)/.test(l)) return;
    const propios = montosDe(linea);
    // El OCR suele dejar el valor en la línea siguiente a la etiqueta.
    montos.push(...(propios.length ? propios : montosDe(lineas[i + 1] ?? '')));
  });
  const total = montos.length ? Math.max(...montos) : undefined;
  // Un total menor que el subtotal es una lectura dañada: mejor que el usuario lo escriba.
  return total !== undefined && total >= subtotal ? total : undefined;
}

/** Monto junto a una etiqueta como "¿Cuánto?" o "Valor enviado": en la misma línea o al final de la siguiente. */
function montoEtiquetado(lineas: string[]): number | undefined {
  for (let i = 0; i < lineas.length; i++) {
    const etiqueta = sinTildes(lineas[i]).match(ETIQUETA_MONTO);
    if (!etiqueta) continue;
    const fuente = /\d/.test(etiqueta[1]) ? etiqueta[1] : lineas[i + 1] ?? '';
    // Sin el signo de pesos solo vale un número con separador de miles: así no entran referencias ni celulares.
    const monto = fuente.match(/\$\s*(\d[\d.,]*)$|(?:^|\s)(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?)$/);
    const valor = monto ? leerMonto(monto[1] ?? monto[2]) : null;
    if (valor) return valor;
  }
  return undefined;
}

const enTitulo = (linea: string) => (linea === linea.toUpperCase()
  ? linea.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, e, c) => e + c.toUpperCase()).replace(/\b(\p{L}\.)+/gu, s => s.toUpperCase())
  : linea).slice(0, 60).trim();

/** Nombre junto a una etiqueta como "Para" o "Comercio". Un nombre con símbolos extraños es una lectura dañada y se descarta. */
function destinatarioDe(lineas: string[]): string | undefined {
  const esNombre = (s: string) => /^[\p{L}\d .*&'-]+$/u.test(s) && (s.match(/\p{L}/gu) ?? []).length >= 3;
  for (let i = 0; i < lineas.length; i++) {
    const etiqueta = sinTildes(lineas[i]).match(ETIQUETA_DESTINO);
    if (!etiqueta) continue;
    if (!etiqueta[1]) {
      const siguiente = lineas[i + 1] ?? '';
      if (esNombre(siguiente)) return enTitulo(siguiente);
      continue;
    }
    // En la misma línea solo se acepta un nombre propio: "Para verificar tu envío" no lo es.
    const resto = lineas[i].slice(lineas[i].length - etiqueta[1].length);
    if (esNombre(resto) && resto.split(/\s+/).every(p => /^(\p{Lu}|de$|del$|la$|los$|las$|y$)/u.test(p))) return enTitulo(resto);
  }
  return undefined;
}

function comercioDe(lineas: string[]): string | undefined {
  const linea = lineas.slice(0, 8).find(l => {
    const letras = (l.match(/\p{L}/gu) ?? []).length;
    return letras >= 4 && letras / l.replace(/\s/g, '').length >= 0.6
      && !/\b(nit|n\.i\.t|factura|fecha|tel|direccion|calle|cra|carrera|resolucion|regimen|documento|tiquete|redeban|credibanco)\b|www|@/.test(sinTildes(l));
  });
  return linea ? enTitulo(linea) : undefined;
}

function categoriaDe(texto: string): string | undefined {
  const t = sinTildes(texto);
  let mejor: string | undefined;
  let aciertos = 0;
  for (const [categoria, palabras] of PALABRAS_CATEGORIA) {
    const n = palabras.filter(p => new RegExp(`\\b${p}`).test(t) && (p.length > 3 || new RegExp(`\\b${p}\\b`).test(t))).length;
    if (n > aciertos) [mejor, aciertos] = [categoria, n];
  }
  return mejor;
}

function tipoDe(texto: string): string {
  const t = sinTildes(texto);
  if (/documento equivalente|tiquete|\bp\.?o\.?s\b/.test(t)) return 'Tiquete POS';
  if (/factura electronica|\bcufe\b/.test(t)) return 'Factura electrónica';
  if (BILLETERA.test(t)) return TRANSFERENCIA.test(t) ? 'Comprobante de transferencia' : 'Comprobante de pago';
  if (DATAFONO.test(t)) return 'Comprobante de pago';
  if (/cuenta de cobro/.test(t)) return 'Cuenta de cobro';
  if (/factura/.test(t)) return 'Factura';
  return 'Recibo';
}

/** Saca los datos de un gasto del texto que devuelve el OCR. Lo que no encuentra queda sin definir. */
export function interpretarTexto(texto: string, hoy: string): ReciboLeido {
  const lineas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const nit = texto.match(/\bN\.?\s*I\.?\s*T\.?\s*[:.#]?\s*(\d[\d.]{5,14})(?:\s*-\s*(\d)\b)?/i);
  const lineaIva = lineas.find(l => /\biva\b/i.test(l) && montosDe(l).length);
  const tipoDocumento = tipoDe(texto);
  // En un comprobante de billetera el encabezado es la app, no el comercio: el nombre y la categoría salen solo del destinatario.
  const billetera = tipoDocumento.startsWith('Comprobante') && BILLETERA.test(sinTildes(texto));
  const comercio = billetera ? destinatarioDe(lineas) : comercioDe(lineas);
  return {
    tipoDocumento,
    comercio,
    nit: nit ? nit[1].replace(/\./g, '') + (nit[2] ? '-' + nit[2] : '') : undefined,
    fecha: fechaDe(texto, hoy),
    total: (billetera ? montoEtiquetado(lineas) : undefined) ?? totalDe(lineas),
    iva: lineaIva ? montosDe(lineaIva).at(-1) : undefined,
    categoria: billetera ? (comercio ? categoriaDe(comercio) : undefined) : lineas.length ? categoriaDe(texto) : undefined,
  };
}

/** Interpreta el QR de una factura electrónica. Devuelve null si el código no es de una factura. */
export function interpretarQr(texto: string): ReciboLeido | null {
  const campos = new Map<string, string>();
  for (const m of texto.matchAll(/([A-Za-z]+)\s*[:=]\s*(\S+)/g)) campos.set(m[1].toLowerCase(), m[2]);
  const total = campos.get('valtolfac') ?? campos.get('valtotfac') ?? campos.get('valtotal');
  if (!total && !campos.has('numfac') && !campos.has('cufe') && !/dian\.gov\.co/i.test(texto)) return null;

  const numero = (valor: string | undefined) => {
    const n = Number(valor);
    return valor && Number.isFinite(n) ? n : undefined;
  };
  const fecha = (campos.get('fecfac') ?? '').replace(/^(\d{4})-?(\d{2})-?(\d{2}).*$/, '$1-$2-$3');
  return {
    tipoDocumento: 'Factura electrónica',
    nit: campos.get('nitfac'),
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : undefined,
    total: numero(total),
    iva: numero(campos.get('valiva')),
  };
}
