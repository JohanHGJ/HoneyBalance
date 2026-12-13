export interface ReciboLeido {
  tipoDocumento: string;
  /** Nombre del comercio o de la persona que recibió el pago, tal como aparece en el comprobante. */
  comercio?: string;
  /** Lo que queda cuando el comprobante no trae nombre: el celular, la llave o el banco de destino en forma legible. */
  destino?: string;
  /** Mensaje, motivo o descripción que el usuario o el comercio pusieron al pago. */
  concepto?: string;
  nit?: string;
  fecha?: string;
  total?: number;
  iva?: number;
  categoria?: string;
}

interface Caja { x0: number; x1: number; y0: number; y1: number }

/** Línea tal como la entrega el OCR, con la posición de cada palabra. */
export interface LineaOcr {
  text: string;
  words: { text: string; bbox: Caja }[];
}

/** Trozo de una línea separado del resto por un hueco ancho: una etiqueta o su valor. */
interface Celda { t: string; x0: number; x1: number }

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const PALABRAS_CATEGORIA: [string, string[]][] = [
  ['Alimentación', ['restaurante', 'supermercado', 'exito', 'carulla', 'jumbo', 'olimpica', 'd1', 'ara', 'mercado', 'panaderia', 'cafe', 'cafeteria', 'pollo', 'pizza', 'hamburgues', 'asadero', 'fruver', 'carnes', 'almuerzo', 'rappi', 'tienda', 'surtimax', 'makro', 'oxxo', 'isimo', 'mcdonald', 'kfc', 'frisby', 'kokoriko', 'crepes', 'domino', 'subway', 'juan valdez', 'tostao', 'starbucks', 'domicilio']],
  ['Transporte', ['gasolina', 'combustible', 'acpm', 'estacion de servicio', 'terpel', 'primax', 'texaco', 'biomax', 'esso', 'mobil', 'zeuss', 'peaje', 'parqueadero', 'taxi', 'uber', 'didi', 'cabify', 'indriver', 'transmilenio', 'sitp', 'tullave', 'pasaje', 'avianca', 'latam', 'wingo']],
  ['Salud', ['drogueria', 'drogas', 'farmacia', 'farmatodo', 'cruz verde', 'la rebaja', 'locatel', 'clinica', 'hospital', 'eps', 'medic', 'laboratorio', 'optica', 'odontolog', 'colsanitas', 'sanitas']],
  ['Casa / Renta', ['arriendo', 'arrendamiento', 'canon', 'inmobiliaria', 'administracion', 'acueducto', 'energia', 'gas natural', 'vanti', 'enel', 'epm', 'empresas publicas', 'servicios publicos', 'codensa', 'celsia', 'emcali', 'afinia', 'air-e', 'triple a', 'surtigas', 'veolia', 'homecenter', 'sodimac', 'ferreteria']],
  ['Ropa', ['ropa', 'calzado', 'zapatos', 'boutique', 'moda', 'zara', 'jeans', 'arturo calle', 'koaj', 'studio f', 'bershka', 'adidas', 'nike']],
  ['Educación', ['universidad', 'colegio', 'instituto', 'matricula', 'libreria', 'papeleria', 'curso', 'icetex', 'sena', 'platzi', 'udemy', 'duolingo']],
  ['Entretenimiento', ['cine', 'cinema', 'cinemark', 'cinepolis', 'procinal', 'teatro', 'bar', 'discoteca', 'boleta', 'tuboleta', 'juegos', 'steam', 'playstation', 'xbox', 'nintendo']],
  ['Suscripciones', ['netflix', 'spotify', 'claro', 'movistar', 'tigo', 'wom', 'etb', 'directv', 'disney', 'hbo', 'prime video', 'youtube', 'icloud', 'deezer', 'crunchyroll', 'internet', 'suscripcion', 'plan pospago']],
];

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Frases propias de los comprobantes de billeteras y bancos. El nombre de la billetera no basta: un tiquete puede mencionarla como medio de pago.
const BILLETERA = /envio (realizado|exitoso|a banco)|(pago|transferencia|transaccion) exitos[ao]|ejecutada\s+exitosamente|comprobante no\b|pagos? pse|codigo unico cus|llave bre|producto (origen|destino)|de donde salio la plata|detalle del movimiento|movimiento hecho en|pago confirmado|compr[oe]bante de (la )?transferencia|comprobante en linea|\bbre-?b\b|resultado de la transferencia|transaccion (aprobada|enviada)|pasar plata|\bcuanto\?/;
const TRANSFERENCIA = /envio (realizado|exitoso|a banco)|transferencia|paso plata|pasaste plata|pasar plata|llave bre|bre-?b\b|producto destino|numero nequi|^para\b/m;
const DATAFONO = /\brrn\b|redeban|credibanco/;
const ETIQUETA_MONTO = /(?:^|\s)¿?(?:cuanto\s*\??|valor|monto|pagaste|enviaste|transferiste)(?=[\s:]|$)\s*:?\s*(.*)$/;
// Las etiquetas más largas van primero: la alternancia se queda con la primera que coincide.
const E_MONTO = /^(?:cuanto(?: transferiste| enviaste| pagaste)?|valor(?: (?:del pago|de la transferencia|transferido|a transferir|enviado|pagado))?|monto(?: ?total)?|importe|total (?:pagado|a pagar|transferido)|pagaste|enviaste|transferiste)\b\s*[:?]*\s*(.*)$/;
const E_DESTINO = /^(?:pago efectuado a|titular(?: de la)? cuenta destino|nombre del (?:establecimiento|comercio|negocio|servicio|destinatario|beneficiario)|a quien le transferiste|destino del pago|producto destino|cuenta destino|detalle comercio|vas a enviar a|le pagaste a|pasaste plata a|paso plata a|enviado a|enviaste a|enviar a|pagaste a|pagaste en|pagado en|pago en|paga en|pago a|compraste en|compra en|retiro en|destinatario|beneficiario|establecimiento|comercio|negocio|empresa(?=:)|enviaste|destino|nombre|para)(?![\p{L}\d])\s*[:?]*\s*(.*)$/u;
const E_CONCEPTO = /^(?:descripcion(?: del pago| del)?|informacion de referencia|conversacion|observaciones|observacion|concepto|mensaje|motivo|nota)(?![\p{L}\d])\s*:?\s*(.*)$/u;
const E_TELEFONO = /^(?:numero (?:nequi|daviplata|de celular|celular)|n[°ºo*]\.? de celular|celular|cel)(?![\p{L}\d])\s*:?\s*(.*)$/u;
const E_LLAVE = /^(?:llave(?: destino| bre-?b)?|a la llave)(?![\p{L}\d])\s*:?\s*(.*)$/u;
const E_BANCO = /^(?:banco(?: destino)?|entidad(?: destino)?)(?![\p{L}\d])\s*:?\s*(.*)$/u;
// Etiquetas que nunca traen el nombre, y la leyenda VIGILADO del pie: sirven para saber dónde termina el valor de la etiqueta anterior.
const E_OTRA = /^(?:fecha|hora|referencia|numero|n[°ºo*]\.? ?de|tipo|estado|costo|saldo|codigo|cus\b|comprobante|de donde|producto|cuenta|origen|total|canal|factura|secuencia|operacion|direccion|terminal|aprobacion|autorizacion|id\b|algun problema|datos de|informacion|su numero|propina|identificacion|documento|vigilado)(?![\p{L}\d])/u;
const E_ORIGEN = /^(?:origen|(?:producto|cuenta)(?: de)? origen|de|desde|usuario|informacion personal|datos del (?:cliente|remitente|pagador))\s*:?$/;
const PRODUCTO = /^(?:cuenta|ahorros?|corriente|deposito|tarjeta|alfanumerico|banco|bancolombia|davivienda|daviplata|nequi|nu|nubank|bbva)\b/;
const BANCOS = ['Bancolombia', 'Davivienda', 'Daviplata', 'Nequi', 'Banco de Bogotá', 'Banco de Occidente', 'Banco Popular', 'Banco Caja Social', 'Banco Agrario', 'BBVA', 'AV Villas', 'Colpatria', 'Itaú', 'Falabella', 'Nu', 'Lulo', 'Movii', 'Ualá', 'Dale'];
const TELEFONO = /^(?:\+?57\s?)?(3\d{2})[\s.-]?(\d{3})[\s.-]?(\d{4})$/;
const DINERO = /\$\s*(\d[\d.,]*(?:\s\d{3}[.,]\d{2})?)\s*(?:cop)?$|(?:^|\s)(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?)\s*(?:cop)?$/i;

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
  for (const m of texto.matchAll(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g)) agregar(m.index, +m[1], +m[2], +m[3]);
  for (const m of texto.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/g)) {
    agregar(m.index, m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  }
  const conMes = new RegExp(`\\b(\\d{1,2})\\s*(?:de\\s+)?(${MESES.join('|')})[a-z]*\\.?\\s*(?:del?\\s*)?(\\d{4})(?!\\d)`, 'g');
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

/** Parte cada línea en celdas por los huecos anchos. Sin posiciones, un tabulador separa las columnas. */
function filasDe(texto: string, lineas?: LineaOcr[]): Celda[][] {
  if (!lineas?.length) {
    return texto.split(/\r?\n/).filter(l => l.trim()).map(l => l.split('\t')
      .map((t, i) => ({ t: t.trim(), x0: i * 1000, x1: i * 1000 + 999 }))
      .filter(c => c.t));
  }
  return lineas.map(linea => {
    const palabras = linea.words.filter(p => p.text.trim());
    const altos = palabras.map(p => p.bbox.y1 - p.bbox.y0).sort((a, b) => a - b);
    const alto = altos[altos.length >> 1] ?? 0;
    const celdas: Celda[] = [];
    palabras.forEach((p, i) => {
      const previa = celdas.at(-1);
      if (previa && i > 0 && p.bbox.x0 - palabras[i - 1].bbox.x1 <= 1.5 * alto) {
        previa.t += ' ' + p.text;
        previa.x1 = p.bbox.x1;
      } else celdas.push({ t: p.text, x0: p.bbox.x0, x1: p.bbox.x1 });
    });
    return celdas;
  }).filter(f => f.length);
}

/** Texto de una celda listo para compararlo con las etiquetas: sin tildes ni los signos o iconos del comienzo. */
const etiquetaDe = (t: string) => sinTildes(t).replace(/^[^\p{L}\d]+/u, '').trim();
const esEtiqueta = (t: string) => {
  const e = etiquetaDe(t);
  return [E_MONTO, E_DESTINO, E_CONCEPTO, E_TELEFONO, E_LLAVE, E_BANCO].some(r => r.test(e) && !e.replace(r, '$1')) || E_OTRA.test(e);
};
const seSolapan = (a: Celda, b: Celda) => a.x0 <= b.x1 && b.x0 <= a.x1;
/** Quita del valor los signos sueltos de los bordes y lo que sigue a un guion o un paréntesis. */
const limpiar = (t: string) => t.replace(/^[^\p{L}\d@*$]+|[^\p{L}\d*.]+$/gu, '').replace(/\s+[-–|]\s.*$|\s*[[(].*$/u, '').trim();

/**
 * Valores posibles de la etiqueta que ocupa la celda j de la fila i, del más probable al menos: lo que sigue en la misma celda,
 * la celda de la derecha (con las líneas en que continúa) y las celdas de debajo hasta la siguiente etiqueta.
 */
function valoresDe(filas: Celda[][], i: number, j: number, resto: string): string[] {
  if (resto) return [resto];
  const etiqueta = filas[i][j];
  const valores: string[] = [];
  const derecha = filas[i][j + 1];
  let k = i + 1;
  if (derecha && !esEtiqueta(derecha.t)) {
    let valor = derecha.t;
    // Un valor largo a la derecha sigue en la línea de abajo, que no tiene nada en la columna de la etiqueta.
    for (; k <= i + 2 && filas[k]?.length === 1 && filas[k][0].x0 > etiqueta.x1 && seSolapan(filas[k][0], derecha) && !esEtiqueta(filas[k][0].t); k++) valor += ' ' + filas[k][0].t;
    valores.push(valor);
    return valores;
  }
  for (; k <= i + 3 && filas[k]; k++) {
    const debajo = filas[k].find(c => seSolapan(c, etiqueta));
    if (!debajo) continue;
    if (esEtiqueta(debajo.t)) break;
    // Una línea que termina en preposición sigue en la de abajo.
    if (valores.length && /\s(de|del|la|los|las|y|e)$/i.test(valores.at(-1)!)) valores[valores.length - 1] += ' ' + debajo.t;
    else valores.push(debajo.t);
  }
  return valores;
}

/** Recorre las celdas que empiezan por una etiqueta del patrón y entrega sus valores posibles. */
function* etiquetados(filas: Celda[][], patron: RegExp): Generator<{ etiqueta: string; valores: string[]; i: number; j: number; junto: boolean }> {
  for (let i = 0; i < filas.length; i++) {
    for (let j = 0; j < filas[i].length; j++) {
      const celda = filas[i][j];
      const etiqueta = etiquetaDe(celda.t);
      const m = etiqueta.match(patron);
      if (!m) continue;
      const resto = m[1] ? celda.t.slice(celda.t.length - m[1].length) : '';
      yield { etiqueta, valores: valoresDe(filas, i, j, resto), i, j, junto: !!resto };
    }
  }
}

const dineroDe = (t: string) => {
  const m = t.trim().match(DINERO);
  return (m && leerMonto(m[1] ?? m[2])) || undefined;
};

/** Monto junto a su etiqueta: al lado, debajo o, si la etiqueta va de pie de la cifra, encima. */
function montoPorCeldas(filas: Celda[][]): number | undefined {
  for (const { valores, i, j } of etiquetados(filas, E_MONTO)) {
    const encima = filas[i - 1]?.find(c => seSolapan(c, filas[i][j]));
    for (const valor of [...valores, ...(encima && /^\$\s*[\d.,]+$/.test(encima.t) ? [encima.t] : [])]) {
      const monto = dineroDe(valor) ?? leerMonto(valor.match(/\$\s*(\d[\d.,]*\d)/)?.[1] ?? '');
      if (monto) return monto;
    }
  }
  // Sin etiqueta solo vale un monto con signo de pesos que sea el único del comprobante.
  const sueltos = new Set(filas.flat().filter(c => /^\$\s*[\d.,]+(\s*cop)?$/i.test(c.t)).map(c => dineroDe(c.t)));
  return sueltos.size === 1 ? [...sueltos][0] : undefined;
}

const esNombre = (s: string) => /^[\p{L}\d .,*&'’-]+$/u.test(s) && (s.match(/\p{L}/gu) ?? []).length >= 3
  && !/\d{4}/.test(s) && !PRODUCTO.test(sinTildes(s)) && !esEtiqueta(s);
const bancoDe = (s: string) => BANCOS.find(b => new RegExp(`\\b${sinTildes(b)}\\b`).test(sinTildes(s)));

/**
 * Quién recibió la plata. El nombre sale solo del valor de una etiqueta de destino ("Para", "Pago en", "Producto destino"...),
 * nunca del titular que envía. Si el comprobante no trae nombre queda, en este orden, el celular, la llave o el banco de destino.
 */
function destinatarioDe(filas: Celda[][]): Pick<ReciboLeido, 'comercio' | 'destino'> {
  let telefono: string | undefined;
  let llave: string | undefined;
  let banco: string | undefined;
  const anotar = (valor: string, contexto: string) => {
    const tel = valor.replace(/^@/, '').match(TELEFONO);
    if (tel) telefono ??= `${/nequi/.test(contexto) ? 'Nequi' : /daviplata/.test(contexto) ? 'Daviplata' : 'Celular'} ${tel[1]} ${tel[2]} ${tel[3]}`;
    else if (/^@\S+$|^\S+@\S+\.\S+$/.test(valor)) llave ??= `Llave ${valor}`;
    else if (bancoDe(valor)) banco ??= `Transferencia a ${bancoDe(valor)}`;
    return !!tel;
  };

  // "Nombre" a secas es de quien envía cuando va bajo un encabezado de origen.
  const origen = new Set<number>();
  let enOrigen = false;
  filas.forEach((fila, i) => {
    // El icono del encabezado suele leerse como una o dos letras sueltas delante.
    const e = etiquetaDe(fila[0].t).replace(/^\S{1,2}\s+(?=origen|destino)/, '');
    if (E_ORIGEN.test(e)) enOrigen = true;
    else if (/^(destino|producto destino|cuenta destino|para)\b/.test(e)) enOrigen = false;
    if (enOrigen) origen.add(i);
  });

  for (const { etiqueta, valores, i, junto } of etiquetados(filas, E_DESTINO)) {
    if (etiqueta.startsWith('nombre') && !etiqueta.startsWith('nombre del') && origen.has(i)) continue;
    let contexto = etiqueta;
    for (const crudo of valores) {
      // "Enviaste $ 25.000 a María López": el nombre va tras el monto.
      const valor = limpiar(crudo.replace(/^.*\$\s*[\d.,]+\s+(?:a|en)\s+/i, ''));
      if (anotar(valor, contexto)) continue;
      contexto += ' ' + sinTildes(valor);
      if (!esNombre(valor)) continue;
      // En la misma celda que la etiqueta solo se acepta un nombre propio: "Para verificar tu envío" no lo es.
      if (junto && !/^[\p{Lu}\d]/u.test(valor)) continue;
      return { comercio: enTitulo(etiqueta.startsWith('retiro en') ? `Retiro en ${valor}` : valor) };
    }
  }
  for (const { etiqueta, valores } of etiquetados(filas, E_TELEFONO)) valores.slice(0, 1).forEach(v => anotar(limpiar(v), etiqueta));
  for (const { etiqueta, valores } of etiquetados(filas, E_LLAVE)) {
    const valor = limpiar(valores[0] ?? '');
    if (!anotar(valor, etiqueta) && /^[\w.@-]{5,40}$/.test(valor) && /\D/.test(valor)) llave ??= `Llave ${valor}`;
  }
  for (const { etiqueta, valores } of etiquetados(filas, E_BANCO)) valores.slice(0, 1).forEach(v => anotar(limpiar(v), etiqueta));
  return { destino: telefono ?? llave ?? banco };
}

/** Mensaje, motivo o descripción del pago, en una sola línea. */
function conceptoDe(filas: Celda[][]): string | undefined {
  for (const { valores } of etiquetados(filas, E_CONCEPTO)) {
    // Las líneas siguientes solo continúan el concepto mientras sean texto corriente.
    const hasta = valores.findIndex((v, n) => n > 0 && !/^[\p{L}\d .,;:()#%°/-]+$/u.test(v));
    const texto = valores.slice(0, hasta < 0 ? undefined : hasta).join(' ').replace(/\s+/g, ' ').replace(/^[^\p{L}\d]+|[^\p{L}\d.)]+$/gu, '');
    if ((texto.match(/\p{L}/gu) ?? []).length < 3 || esEtiqueta(texto)) continue;
    const titulo = enTitulo(texto.length > 60 ? texto.slice(0, texto.lastIndexOf(' ', 60)) : texto);
    return titulo[0].toUpperCase() + titulo.slice(1);
  }
  return undefined;
}

/**
 * Nombre que se propone para el gasto. En una transferencia a una persona, un concepto corto dice mejor de qué fue el gasto
 * y va delante del nombre ("Arriendo - María López"); en un pago a un comercio manda el comercio.
 */
export function nombreDelGasto(r: ReciboLeido): string {
  const concepto = r.concepto && r.concepto.length <= 30 ? r.concepto : undefined;
  if (!r.comercio) return concepto ?? r.destino ?? '';
  return (concepto && r.tipoDocumento === 'Comprobante de transferencia' ? `${concepto} - ${r.comercio}` : r.comercio).slice(0, 60).trim();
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
  const t = sinTildes(texto).replace(/mercado\s*(pago|libre)/g, ' ');
  let mejor: string | undefined;
  let aciertos = 0;
  for (const [categoria, palabras] of PALABRAS_CATEGORIA) {
    const n = palabras.filter(p => new RegExp(`\\b${p}`).test(t) && (p.length > 4 || new RegExp(`\\b${p}\\b`).test(t))).length;
    if (n > aciertos) [mejor, aciertos] = [categoria, n];
  }
  return mejor;
}

function tipoDe(texto: string): string {
  const t = sinTildes(texto);
  if (/^movimientos$/m.test(t)) return 'Lista de movimientos';
  if (/documento equivalente|tiquete|\bp\.?o\.?s\b/.test(t)) return 'Tiquete POS';
  if (/factura electronica|\bcufe\b/.test(t)) return 'Factura electrónica';
  if (BILLETERA.test(t)) return TRANSFERENCIA.test(t) ? 'Comprobante de transferencia' : 'Comprobante de pago';
  if (DATAFONO.test(t)) return 'Comprobante de pago';
  if (/cuenta de cobro/.test(t)) return 'Cuenta de cobro';
  if (/factura/.test(t)) return 'Factura';
  return 'Recibo';
}

/** Saca los datos de un gasto del texto que devuelve el OCR. Lo que no encuentra queda sin definir. */
export function interpretarTexto(texto: string, hoy: string, lineasOcr?: LineaOcr[]): ReciboLeido {
  const lineas = texto.split(/\r?\n/).map(l => l.replace(/\t/g, ' ').trim()).filter(Boolean);
  const tipoDocumento = tipoDe(lineas.join('\n'));
  // La lista de movimientos de una billetera mezcla varios pagos: no hay un gasto que proponer.
  if (tipoDocumento === 'Lista de movimientos') return { tipoDocumento };
  const nit = texto.match(/\bN\.?\s*I\.?\s*T\.?\s*[:.#]?\s*(\d[\d.]{5,14})(?:\s*-\s*(\d)\b)?/i);
  const lineaIva = lineas.find(l => /\biva\b/i.test(l) && montosDe(l).length);
  // En un comprobante de billetera el encabezado es la app, no el comercio: el nombre y la categoría salen solo del destinatario.
  const billetera = tipoDocumento.startsWith('Comprobante') && BILLETERA.test(sinTildes(texto));
  const filas = billetera ? filasDe(texto, lineasOcr) : [];
  const { comercio, destino } = billetera ? destinatarioDe(filas) : { comercio: comercioDe(lineas), destino: undefined };
  const concepto = billetera ? conceptoDe(filas) : undefined;
  const base = [comercio, concepto].filter(Boolean).join(' ');
  return {
    tipoDocumento,
    comercio,
    destino,
    concepto,
    nit: nit ? nit[1].replace(/\./g, '') + (nit[2] ? '-' + nit[2] : '') : undefined,
    fecha: fechaDe(texto, hoy),
    total: (billetera ? montoPorCeldas(filas) ?? montoEtiquetado(lineas) : undefined) ?? totalDe(lineas),
    // En un comprobante de billetera la palabra IVA solo aparece en avisos de tarifas.
    iva: lineaIva && !billetera ? montosDe(lineaIva).at(-1) : undefined,
    categoria: billetera ? (base ? categoriaDe(base) : undefined) : lineas.length ? categoriaDe(texto) : undefined,
  };
}

/** Dice si a la lectura le falta lo esencial y vale la pena leer la foto otra vez con otro realce. */
export function leFalta(r: ReciboLeido): boolean {
  return r.tipoDocumento !== 'Lista de movimientos' && (r.total == null || (r.tipoDocumento.startsWith('Comprobante') && !r.comercio));
}

/** Junta dos lecturas de la misma foto: manda la que encontró más y la otra solo rellena lo que falte si vio el mismo documento. */
export function completar(a: ReciboLeido, b: ReciboLeido): ReciboLeido {
  const puntos = (r: ReciboLeido) => (r.total != null ? 2 : 0) + (r.comercio ? 2 : 0) + (r.fecha ? 2 : 0) + (r.tipoDocumento === 'Recibo' ? 0 : 1);
  const definidos = (r: ReciboLeido) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined));
  const [mejor, otra] = puntos(b) > puntos(a) ? [b, a] : [a, b];
  return mejor.tipoDocumento === otra.tipoDocumento ? { ...definidos(otra), ...definidos(mejor) } as ReciboLeido : mejor;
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
