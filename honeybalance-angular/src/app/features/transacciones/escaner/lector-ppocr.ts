import { LineaOcr } from './interpretar-recibo';

/** Rectángulo de una línea de texto: centro, lado a lo largo del texto, lado a lo alto e inclinación en radianes. */
export interface CajaTexto { cx: number; cy: number; largo: number; alto: number; angulo: number }
export interface TrozoLeido extends CajaTexto { texto: string }

/** Módulo mínimo de WebAssembly con una instrucción SIMD: solo es válido donde el navegador la admite. */
const MODULO_SIMD = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11];

/**
 * El lector principal necesita SIMD y unos 250 MB libres mientras lee: en un teléfono de menos de 4 GB lee el de respaldo.
 * Solo Chrome dice cuánta memoria tiene el dispositivo; donde no se sabe, se intenta.
 */
export function admiteLectorPrincipal(): boolean {
  const gigas = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  return gigas >= 4 && WebAssembly.validate(new Uint8Array(MODULO_SIMD));
}

/** Probabilidad a partir de la cual un punto del mapa del detector es texto. */
const UMBRAL_PUNTO = 0.3;
const UMBRAL_CAJA = 0.6;
/** El detector marca el núcleo encogido de cada línea; este factor le devuelve el margen (el mismo de PaddleOCR). */
const MARGEN = 1.6;
/** Por debajo de esta inclinación la línea se toma como recta: enderezarla solo emborrona el recorte. */
const ANGULO_MINIMO = 0.02;

/** Convierte el mapa de probabilidades del detector en las cajas de las líneas de texto, en coordenadas del mapa. */
export function cajasDe(mapa: Float32Array, ancho: number, alto: number): CajaTexto[] {
  const visto = new Uint8Array(ancho * alto);
  const cajas: CajaTexto[] = [];
  for (let inicio = 0; inicio < mapa.length; inicio++) {
    if (visto[inicio] || mapa[inicio] < UMBRAL_PUNTO) continue;
    const puntos = [inicio];
    visto[inicio] = 1;
    let suma = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let k = 0; k < puntos.length; k++) {
      const p = puntos[k];
      const x = p % ancho;
      const y = (p - x) / ancho;
      suma += mapa[p]; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
      for (const v of [x + 1 < ancho ? p + 1 : -1, x > 0 ? p - 1 : -1, p + ancho, p - ancho]) {
        if (v >= 0 && v < mapa.length && !visto[v] && mapa[v] >= UMBRAL_PUNTO) {
          visto[v] = 1;
          puntos.push(v);
        }
      }
    }
    const n = puntos.length;
    if (n < 6 || suma / n < UMBRAL_CAJA) continue;
    const mx = sx / n;
    const my = sy / n;
    // El eje principal de la mancha da la inclinación de la línea.
    let angulo = 0.5 * Math.atan2(2 * (sxy / n - mx * my), sxx / n - mx * mx - (syy / n - my * my));
    if (Math.abs(angulo) < ANGULO_MINIMO) angulo = 0;
    const cos = Math.cos(angulo);
    const sen = Math.sin(angulo);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of puntos) {
      const x = (p % ancho) - mx;
      const y = Math.floor(p / ancho) - my;
      const a = x * cos + y * sen;
      const b = y * cos - x * sen;
      if (a < a0) a0 = a;
      if (a > a1) a1 = a;
      if (b < b0) b0 = b;
      if (b > b1) b1 = b;
    }
    const largo = a1 - a0 + 1;
    const grosor = b1 - b0 + 1;
    // El texto vertical de un comprobante es un sello o una leyenda del margen.
    if (Math.min(largo, grosor) < 3 || Math.abs(angulo) > Math.PI / 4 || grosor > 1.5 * largo) continue;
    const margen = (largo * grosor * MARGEN) / (2 * (largo + grosor));
    const a = (a0 + a1) / 2;
    const b = (b0 + b1) / 2;
    cajas.push({ cx: mx + a * cos - b * sen, cy: my + a * sen + b * cos, largo: largo + 2 * margen, alto: grosor + 2 * margen, angulo });
  }
  return cajas;
}

/** Texto de la salida del reconocedor (pasos x letras): en cada paso gana una letra; las repeticiones seguidas y los huecos (índice 0) se quitan. */
export function decodificar(salida: ArrayLike<number>, pasos: number, letras: string[]): { texto: string; confianza: number } {
  const clases = salida.length / pasos;
  let texto = '';
  let suma = 0;
  let n = 0;
  let previa = 0;
  for (let t = 0; t < pasos; t++) {
    let mejor = 0;
    for (let k = 1; k < clases; k++) if (salida[t * clases + k] > salida[t * clases + mejor]) mejor = k;
    if (mejor && mejor !== previa) {
      texto += letras[mejor] ?? '';
      suma += salida[t * clases + mejor];
      n++;
    }
    previa = mejor;
  }
  texto = texto.trim();
  return { texto, confianza: texto ? suma / n : 0 };
}

/** Ordena los trozos leídos en renglones, con la caja de cada trozo como la espera el intérprete. */
export function renglonesDe(trozos: TrozoLeido[]): LineaOcr[] {
  // Inclinación de la foto: la mediana de los trozos largos. Las posiciones se calculan con la foto enderezada.
  const angulos = trozos.filter(t => t.largo > 3 * t.alto).map(t => t.angulo).sort((a, b) => a - b);
  const giro = angulos[angulos.length >> 1] ?? 0;
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);
  const palabras = trozos.map(t => {
    const x = t.cx * cos + t.cy * sen;
    const y = t.cy * cos - t.cx * sen;
    return { text: t.texto, y, alto: t.alto, bbox: { x0: Math.round(x - t.largo / 2), x1: Math.round(x + t.largo / 2), y0: Math.round(y - t.alto / 2), y1: Math.round(y + t.alto / 2) } };
  }).sort((a, b) => a.y - b.y);

  const renglones: { y: number; alto: number; palabras: typeof palabras }[] = [];
  for (const p of palabras) {
    const r = renglones.at(-1);
    // Dos trozos uno encima del otro no son del mismo renglón aunque sus centros queden cerca.
    const apilado = r?.palabras.some(q => Math.min(q.bbox.x1, p.bbox.x1) - Math.max(q.bbox.x0, p.bbox.x0) > 0.3 * Math.min(q.bbox.x1 - q.bbox.x0, p.bbox.x1 - p.bbox.x0));
    if (r && !apilado && Math.abs(p.y - r.y) < 0.5 * Math.min(p.alto, r.alto)) {
      r.palabras.push(p);
      r.y += (p.y - r.y) / r.palabras.length;
    } else renglones.push({ y: p.y, alto: p.alto, palabras: [p] });
  }
  return renglones.map(r => {
    const words = r.palabras.sort((a, b) => a.bbox.x0 - b.bbox.x0).map(({ text, bbox }) => ({ text, bbox }));
    return { text: words.map(p => p.text).join(' '), words };
  });
}
