import { leerMonto } from '../escaner/interpretar-recibo';

export type Duda = 'sin-monto' | 'sin-nombre' | 'varios-montos' | 'fecha-futura' | 'prestamo';

export interface MovimientoInterpretado {
  nombre: string;
  monto: number | null;
  /** Lectura literal de una cifra suelta menor de mil ("almuerzo 25"): `monto` propone 25.000 y esta, 25. */
  montoAlternativo?: number;
  tipo: 'gasto' | 'ingreso';
  fecha: string;
  categoria: string;
  dudas: Duda[];
  /** Datos extra que la vista previa muestra tal cual (en Empresa: el tercero y el IVA). */
  etiquetas?: string[];
}

export interface MovimientoPrevio {
  nombre: string;
  categoria?: string;
}

const PALABRAS_CATEGORIA: [string, string[]][] = [
  ['Alimentación', ['almuerzo', 'desayuno', 'cena', 'comida', 'mercado', 'restaurante', 'supermercado', 'exito', 'carulla', 'jumbo', 'olimpica', 'd1', 'ara', 'panaderia', 'pan', 'cafe', 'cafeteria', 'pollo', 'pizza', 'hamburgues', 'empanada', 'fruver', 'domicilio', 'rappi', 'corrientazo', 'gaseosa']],
  ['Transporte', ['taxi', 'uber', 'didi', 'indriver', 'cabify', 'bus', 'buseta', 'transmilenio', 'sitp', 'metro', 'pasaje', 'gasolina', 'tanqueada', 'peaje', 'parqueadero', 'moto', 'soat', 'tecnomecanica']],
  ['Casa / Renta', ['arriendo', 'administracion', 'luz', 'agua', 'gas', 'energia', 'acueducto', 'servicios', 'epm', 'enel', 'vanti', 'ferreteria', 'homecenter']],
  ['Entretenimiento', ['cine', 'cerveza', 'pola', 'trago', 'bar', 'rumba', 'discoteca', 'concierto', 'boleta', 'teatro', 'juego']],
  ['Salud', ['drogueria', 'farmacia', 'medic', 'cita', 'eps', 'clinica', 'hospital', 'odontolog', 'optica', 'examen', 'gimnasio', 'gym']],
  ['Ropa', ['ropa', 'zapatos', 'tenis', 'camisa', 'pantalon', 'jean', 'jeans', 'chaqueta', 'calzado']],
  ['Educación', ['universidad', 'colegio', 'matricula', 'semestre', 'curso', 'libro', 'papeleria', 'utiles']],
  // "prime\\b" va con límite para que no case con "primer" ni "primera".
  ['Suscripciones', ['netflix', 'spotify', 'disney', 'hbo', 'max', 'prime\\b', 'youtube', 'icloud', 'google one', 'apple music', 'apple tv', 'paramount', 'crunchyroll', 'deezer', 'claude', 'chatgpt', 'openai', 'copilot', 'canva', 'microsoft', 'adobe', 'dropbox', 'duolingo', 'game pass', 'xbox live', 'playstation plus', 'ps plus', 'plan', 'claro', 'movistar', 'tigo', 'wom', 'internet', 'suscripcion', 'subscripcion', 'membresia']],
  ['Ahorro', ['ahorro', 'ahorre', 'alcancia', 'cdt']],
  ['Deudas', ['deuda', 'cuota', 'credito', 'tarjeta', 'prestamo', 'icetex']],
  ['Freelance', ['freelance', 'honorarios']],
  ['Nómina', ['nomina', 'sueldo', 'salario', 'quincena']],
];

const UNIDADES = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiun', 'veintidos', 'veintitres', 'veinticuatro', 'veinticinco', 'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve'];
const DECENAS = ['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CENTENAS = ['ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const MIL = /^(mil|k|lucas?|barras?)$/;
const MILLON = /^(millon|millones|palos?|m)$/;
const PESOS = /^(pesos?|cop)$/;
const CIFRA = /^\d+(?:[.,]\d+)*$/;
const INGRESO = /\bme (pagaron|consignaron|llego|llegaron|transfirieron|giraron|depositaron|prestaron)\b|\b(recibi|ingreso|sueldo|salario|quincena|nomina|vendi|cobre)\b/;
const VERBOS_CON_ME = ['pagaron', 'consignaron', 'llego', 'llegaron', 'transfirieron', 'giraron', 'depositaron', 'costo', 'salio', 'valio'];
// El dictado confunde las formas del verbo: "compré" llega como "compre" o "cómprate".
const VERBOS = ['pague', 'pago', 'pagamos', 'compre', 'comprate', 'compro', 'compramos', 'gaste', 'gastamos', 'recibi', 'cobre'];
const CONECTORES = ['de', 'del', 'en', 'el', 'la', 'los', 'las', 'por', 'para', 'con', 'a', 'al', 'y', 'un', 'una', 'unos', 'unas'];
const ANTES_DEL_MONTO = ['de', 'por', 'en', 'a', 'costo', 'valio', 'salio', 'fue', 'fueron', 'son', 'es'];
const PONER = ['ponlo', 'ponla', 'ponle', 'pon', 'ponga', 'pongalo', 'ponerlo', 'metelo'];
const ANTES_DE_CATEGORIA = ['pertenece', 'corresponde', 'va', 'es', 'a', 'en', 'de', 'la', 'como', 'con', 'y', ...PONER];
const TRAS_CATEGORIA = ['categoria', 'categorias', 'de', 'la', 'el', 'es', 'a', 'en', 'como'];
const ANIO = /^(19|20)\d{2}$/;

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const esMedio = (t: string | undefined) => t === 'medio' || t === 'media';
const mesDe = (t: string | undefined) => (t && t.length >= 3 ? MESES.findIndex((m) => m.startsWith(t)) + 1 : 0);
const esUnidad = (t: string | undefined) => MIL.test(t ?? '') || MILLON.test(t ?? '') || PESOS.test(t ?? '');
// Cada categoría del formulario por sus palabras: "Casa / Renta" se puede nombrar como "casa" o como "renta".
const NOMBRES_CATEGORIA = PALABRAS_CATEGORIA.map(([categoria]) => ({ categoria, palabras: sinTildes(categoria).split(/[^a-z]+/) }));
const mismaPalabra = (a: string, b: string) => a === b || a === b + 's' || a === b + 'es' || b === a + 's' || b === a + 'es';

interface Cantidad {
  valor: number;
  fin: number;
  fuerte: boolean;
}

/** Número de 0 a 999 escrito con palabras, a partir de la posición `i`. */
function enPalabras(n: string[], i: number): Cantidad | null {
  let j = i;
  let valor = 0;
  const centena = n[j] === 'cien' ? 0 : CENTENAS.indexOf((n[j] ?? '').replace(/as$/, 'os'));
  if (centena >= 0) {
    valor = (centena + 1) * 100;
    j++;
  }
  const unidad = (t: string | undefined) => UNIDADES.indexOf((t ?? '').replace(/^(veinti)?un[oa]$/, '$1un'));
  const decena = DECENAS.indexOf(n[j]);
  if (decena >= 0) {
    valor += (decena + 3) * 10;
    j++;
    if (n[j] === 'y' && unidad(n[j + 1]) > 0 && unidad(n[j + 1]) < 10) {
      valor += unidad(n[j + 1]);
      j += 2;
    }
  } else if (unidad(n[j]) >= 0) {
    valor += unidad(n[j]);
    j++;
  }
  return j > i ? { valor, fin: j, fuerte: false } : null;
}

function cantidadEn(n: string[], i: number): Cantidad | null {
  const t = n[i] ?? '';
  if (!CIFRA.test(t)) return enPalabras(n, i);
  const valor = leerMonto(t);
  if (valor === null) return null;
  return { valor, fin: i + 1, fuerte: valor >= 1000 || /^\d{1,3}(?:[.,]\d{3})+/.test(t) };
}

/** Un monto que empieza en `i`: cifra o palabras, con sus multiplicadores. `fuerte` indica que no admite otra lectura. */
function montoEn(n: string[], i: number): Cantidad | null {
  let j = i;
  let fuerte = false;
  if (n[j] === '$') {
    fuerte = true;
    j++;
  }
  const base = esMedio(n[j]) ? { valor: 0.5, fin: j + 1, fuerte: false } : cantidadEn(n, j);
  let valor = 1;
  if (base) {
    valor = base.valor;
    fuerte ||= base.fuerte;
    j = base.fin;
  } else if (!(n[j] === 'mil' || (MILLON.test(n[j] ?? '') && n[j] !== 'm' && n[j + 1] === 'y' && esMedio(n[j + 2])))) {
    return null;
  }

  if (MILLON.test(n[j] ?? '')) {
    valor *= 1_000_000;
    fuerte = true;
    j++;
    const resto = cantidadEn(n, j);
    if (n[j] === 'y' && esMedio(n[j + 1])) {
      valor += 500_000;
      j += 2;
    } else if (resto && resto.valor < 1000 && MIL.test(n[resto.fin] ?? '')) {
      valor += resto.valor * 1000;
      j = resto.fin + 1;
    } else if (resto && resto.valor >= 100 && resto.valor < 1000) {
      // "3 palos 200" y "un millón doscientos": las centenas sueltas tras el millón son miles.
      valor += resto.valor * 1000;
      j = resto.fin;
    }
  } else if (MIL.test(n[j] ?? '')) {
    valor *= 1000;
    fuerte = true;
    j++;
    const resto = cantidadEn(n, j);
    if (resto && resto.valor >= 100 && resto.valor < 1000) {
      valor += resto.valor;
      j = resto.fin;
    }
  } else if (!base || base.valor === 0.5) {
    return null;
  } else if (!CIFRA.test(n[i] ?? '') && !fuerte && !PESOS.test(n[j] ?? '')) {
    // Un número en palabras sin unidad suele ser un artículo o una cantidad: "un almuerzo", "dos cervezas".
    return null;
  }

  if (n[j] === 'de' && PESOS.test(n[j + 1] ?? '')) j++;
  if (PESOS.test(n[j] ?? '')) {
    fuerte = true;
    j++;
  }
  valor = Math.round(valor);
  return valor > 0 ? { valor, fin: j, fuerte } : null;
}

const aIso = (f: Date) => f.toISOString().slice(0, 10);

function fechaValida(anio: number, mes: number, dia: number): Date | null {
  const f = new Date(Date.UTC(anio, mes - 1, dia));
  return f.getUTCFullYear() === anio && f.getUTCMonth() === mes - 1 && f.getUTCDate() === dia ? f : null;
}

/** Busca la primera expresión de fecha, vacía sus palabras en `n` y devuelve la fecha; nunca posterior a hoy. */
function fechaDe(n: string[], hoy: string): { fecha: string; futura: boolean } {
  const base = new Date(hoy + 'T00:00:00Z');
  const [anio, mes] = [base.getUTCFullYear(), base.getUTCMonth() + 1];
  const haceDias = (dias: number) => aIso(new Date(base.getTime() - dias * 86_400_000));
  const usar = (desde: number, hasta: number) => n.fill('', Math.max(desde, 0), hasta + 1);

  for (let i = 0; i < n.length; i++) {
    const t = n[i];
    const trasDia = n[i - 1] === 'dia' ? i - 1 : i;
    const conEl = n[trasDia - 1] === 'el' ? trasDia - 1 : trasDia;

    if (t === 'ayer' || t === 'anoche') {
      const antes = t === 'ayer' && n[i - 1] === 'de' && n[i - 2] === 'antes';
      usar(antes ? i - 2 : i, i);
      return { fecha: haceDias(antes ? 2 : 1), futura: false };
    }
    if (t === 'antier' || t === 'anteayer' || t === 'hoy') {
      usar(i, i);
      return { fecha: haceDias(t === 'hoy' ? 0 : 2), futura: false };
    }
    if (t === 'manana') {
      // "esta mañana" y "en la mañana" hablan de hoy, no del día siguiente.
      const deHoy = n[i - 1] === 'esta' || n[i - 1] === 'la';
      const inicio = n[i - 1] === 'la' && ['en', 'por'].includes(n[i - 2]) ? i - 2 : deHoy || n[i - 1] === 'pasado' ? i - 1 : i;
      usar(inicio, i);
      return { fecha: hoy, futura: !deHoy };
    }
    if (DIAS.includes(t)) {
      const pasado = n[i + 1] === 'pasado';
      const dias = (base.getUTCDay() - DIAS.indexOf(t) + 7) % 7 || (pasado ? 7 : 0);
      usar(conEl, pasado ? i + 1 : i);
      return { fecha: haceDias(dias), futura: false };
    }

    const corta = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?$/);
    const conMes = /^\d{1,2}$/.test(t) ? mesDe(n[i + 1] === 'de' ? n[i + 2] : n[i + 1]) : 0;
    let dia = 0;
    let mesLeido = 0;
    let anioLeido = 0;
    let fin = i;
    if (corta) {
      [dia, mesLeido] = [+corta[1], +corta[2]];
      anioLeido = corta[3] ? (corta[3].length === 2 ? 2000 + +corta[3] : +corta[3]) : 0;
    } else if (conMes) {
      [dia, mesLeido] = [+t, conMes];
      fin = n[i + 1] === 'de' ? i + 2 : i + 1;
      const trasMes = /^del?$/.test(n[fin + 1] ?? '') ? fin + 2 : fin + 1;
      if (ANIO.test(n[trasMes] ?? '') && !esUnidad(n[trasMes + 1])) {
        anioLeido = +n[trasMes];
        fin = trasMes;
      }
    } else if (/^\d{1,2}$/.test(t) && conEl < i && !esUnidad(n[i + 1])) {
      dia = +t;
    }
    if (!dia) continue;

    let fecha = fechaValida(anioLeido || anio, mesLeido || mes, dia);
    // Sin año o sin mes, una fecha que aún no llega es la del año o el mes anterior.
    if (fecha && aIso(fecha) > hoy && !anioLeido) {
      fecha = mesLeido ? fechaValida(anio - 1, mesLeido, dia) : fechaValida(mes === 1 ? anio - 1 : anio, mes === 1 ? 12 : mes - 1, dia);
    }
    if (!fecha) continue;
    usar(conEl, fin);
    return aIso(fecha) > hoy ? { fecha: hoy, futura: true } : { fecha: aIso(fecha), futura: false };
  }
  return { fecha: hoy, futura: false };
}

function categoriaDe(frase: string, entre?: string[]): string {
  let mejor = '';
  let aciertos = 0;
  for (const [categoria, palabras] of PALABRAS_CATEGORIA) {
    if (entre && !entre.includes(categoria)) continue;
    // Las palabras cortas solo valen enteras: "agua" no es "aguacate" ni "bar" es "barras".
    const cuenta = palabras.filter((p) => new RegExp(`\\b${p}${p.length > 4 ? '' : '\\b'}`).test(frase)).length;
    if (cuenta > aciertos) [mejor, aciertos] = [categoria, cuenta];
  }
  return mejor;
}

/** La categoría del formulario nombrada a partir de `i` ("casa", "renta", "casa y renta", "suscripción"). */
function categoriaEn(n: string[], i: number): { categoria: string; fin: number } | null {
  const es = (c: { palabras: string[] }, t: string | undefined) => !!t && c.palabras.some((p) => mismaPalabra(p, t));
  const hallada = NOMBRES_CATEGORIA.find((c) => es(c, n[i]));
  if (!hallada) return null;
  let fin = i + 1;
  for (;;) {
    const j = n[fin] === 'y' ? fin + 1 : fin;
    if (!es(hallada, n[j])) break;
    fin = j + 1;
  }
  return { categoria: hallada.categoria, fin };
}

/**
 * Busca la categoría dicha en voz alta ("categoría X", "ponlo en X", "es de X" o X sola después del monto) y vacía
 * la cláusula en `n`. Devuelve las categorías del formulario que nombra: ninguna si X no lo es.
 */
function categoriasDichas(n: string[], originales: string[], trasMonto: number): string[] {
  for (let i = 0; i < n.length; i++) {
    const esDe = n[i] === 'es' && n[i + 1] === 'de';
    if (!esDe && !/^categorias?$/.test(n[i]) && !PONER.includes(n[i])) continue;
    let j = i + 1;
    while (TRAS_CATEGORIA.includes(n[j])) j++;
    const halladas: string[] = [];
    for (let c = categoriaEn(n, j); c; c = ['o', 'u', 'y'].includes(n[c.fin]) ? categoriaEn(n, c.fin + 1) : null) {
      halladas.push(c.categoria);
      j = c.fin;
    }
    if (!halladas.length) {
      // "La torta es de chocolate" no habla de categorías.
      if (esDe) continue;
      // No nombra una categoría del formulario: la cláusula llega hasta la siguiente pausa.
      j = i + 1;
      while (n[j] && !/[,.;]$/.test(originales[j++])) {}
    }
    let inicio = i;
    while (ANTES_DE_CATEGORIA.includes(n[inicio - 1])) inicio--;
    n.fill('', inicio, j);
    return halladas;
  }

  // Una categoría suelta al final, después del monto: "unos zapatos, 189.900 pesos, ropa".
  let fin = n.length;
  while (fin > 0 && !n[fin - 1]) fin--;
  let inicio = fin;
  while (inicio > 0 && n[inicio - 1]) inicio--;
  const sola = inicio >= trasMonto && categoriaEn(n, inicio);
  const hayNombre = n.slice(0, inicio).some((t) => t && !CONECTORES.includes(t) && !VERBOS.includes(t));
  if (!sola || sola.fin !== fin || !hayNombre) return [];
  n.fill('', inicio, fin);
  return [sola.categoria];
}

/** Convierte una frase como "almuerzo 25 mil ayer en El Corral" en los datos de un movimiento. `hoy` va como AAAA-MM-DD. */
export function interpretarFrase(texto: string, hoy: string, historial: readonly MovimientoPrevio[] = []): MovimientoInterpretado {
  const originales = texto
    .replace(/\$/g, ' $ ')
    // El dictado puede separar los miles con un espacio: "80 000".
    .replace(/(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?![\d.,]?\d)/g, (cifra) => cifra.replace(/\D/g, ''))
    .replace(/(\d)\s*(k|m|mil|lucas?|palos?|barras?|mill[oó]n(?:es)?)(?![\p{L}\d])/giu, '$1 $2')
    .split(/\s+/)
    .filter(Boolean);
  const n = originales.map((o) => sinTildes(o).replace(/^[^\p{L}\d$]+|[^\p{L}\d$]+$/gu, ''));
  const frase = n.join(' ');
  const dudas: Duda[] = [];

  const { fecha, futura } = fechaDe(n, hoy);
  if (futura) dudas.push('fecha-futura');

  const montos: (Cantidad & { inicio: number })[] = [];
  for (let i = 0; i < n.length; ) {
    // El año de "diciembre de 2026" o "del 2026" no es un monto.
    const esAnio = ANIO.test(n[i]) && !esUnidad(n[i + 1]) && (n[i - 1] === 'del' || mesDe(n[i - 1]) > 0 || (n[i - 1] === 'de' && mesDe(n[i - 2]) > 0));
    const m = esAnio ? null : montoEn(n, i);
    if (m) montos.push({ ...m, inicio: i });
    i = m ? m.fin : i + 1;
  }
  const fuertes = montos.filter((m) => m.fuerte);
  // Entre cifras sueltas, la que va seguida de un sustantivo es una cantidad ("3 amigos"), no el monto.
  const elegido = fuertes[0] ?? montos.find((m) => !n[m.fin] || CONECTORES.includes(n[m.fin])) ?? montos[0];
  if (elegido) {
    // "me costó 12.500", "salió en 18 mil", "fueron 90 mil": lo que introduce el monto no es parte del nombre.
    let inicio = elegido.inicio;
    while (ANTES_DEL_MONTO.includes(n[inicio - 1])) inicio--;
    if (inicio < elegido.inicio && n[inicio - 1] === 'me') inicio--;
    n.fill('', inicio, elegido.fin);
  }
  if (fuertes.length > 1) dudas.push('varios-montos');

  const dichas = categoriasDichas(n, originales, elegido?.fin ?? Infinity);
  // Entre dos categorías dichas ("entretenimiento o suscripciones") decide el resto de la frase.
  const dicha = dichas.length ? categoriaDe(n.join(' '), dichas) || dichas[0] : '';

  let resto = originales.map((original, i) => ({ original, norma: n[i], i })).filter((p) => p.norma);
  for (;;) {
    const [a, b] = [resto[0]?.norma, resto[1]?.norma];
    if (a === 'me' && (VERBOS_CON_ME.includes(b) || VERBOS.includes(b))) resto = resto.slice(2);
    else if (VERBOS.includes(a) || CONECTORES.includes(a)) resto = resto.slice(1);
    else break;
  }
  for (;;) {
    const [ultima, anterior] = [resto.at(-1)?.norma, resto.at(-2)?.norma];
    if (ultima === 'dia' && anterior === 'el') resto = resto.slice(0, -2);
    else if (ultima && CONECTORES.includes(ultima)) resto = resto.slice(0, -1);
    else break;
  }
  const limpio = resto
    // La coma que precedía a un trozo quitado (monto, fecha o categoría) sobra.
    .map((p, k) => (resto[k + 1] && resto[k + 1].i !== p.i + 1 ? p.original.replace(/[,.;:]+$/, '') : p.original))
    .join(' ')
    .replace(/^[\s,.;:¡!¿?-]+|[\s,.;:¡!¿?-]+$/g, '')
    .slice(0, 60);
  const nombre = limpio.charAt(0).toUpperCase() + limpio.slice(1);

  if (/\bpreste\b|\bme prestaron\b/.test(frase)) dudas.push('prestamo');
  if (!elegido && originales.length) dudas.push('sin-monto');
  if (!nombre && elegido) dudas.push('sin-nombre');

  const clave = sinTildes(nombre).trim();
  const previo = clave ? historial.find((h) => h.categoria && sinTildes(h.nombre).trim() === clave) : undefined;

  return {
    nombre,
    monto: elegido ? (elegido.fuerte ? elegido.valor : elegido.valor * 1000) : null,
    ...(elegido && !elegido.fuerte ? { montoAlternativo: elegido.valor } : {}),
    tipo: INGRESO.test(frase) ? 'ingreso' : 'gasto',
    fecha,
    categoria: dicha || (previo?.categoria ?? categoriaDe(frase)),
    dudas,
  };
}
