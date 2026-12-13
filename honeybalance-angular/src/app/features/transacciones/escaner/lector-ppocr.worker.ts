/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm';
import { CajaTexto, cajasDe, decodificar, renglonesDe, TrozoLeido } from './lector-ppocr';

/** Carpeta del sitio con ONNX Runtime y los modelos PP-OCRv5: nada se pide a terceros. */
const RUTA = '/ocr';
/** Lado mayor de la foto al buscar las líneas de texto. */
const LADO_DETECTOR = 960;
const ALTO_LINEA = 48;
const ANCHO_LINEA_MAXIMO = 2400;
/** Un trozo leído con menos confianza que esta es un icono o una mancha. */
const CONFIANZA_MINIMA = 0.7;
const MEDIA_DETECTOR = [0.485, 0.456, 0.406];
const DESVIACION_DETECTOR = [0.229, 0.224, 0.225];

/** Pasa los píxeles al orden en que se entrenó PaddleOCR: planos azul, verde y rojo, normalizados. */
function tensorDe(imagen: ImageData, media: number[], desviacion: number[]): ort.Tensor {
  const { data, width, height } = imagen;
  const plano = width * height;
  const valores = new Float32Array(3 * plano);
  for (let i = 0; i < plano; i++) {
    for (let canal = 0; canal < 3; canal++) valores[canal * plano + i] = (data[i * 4 + 2 - canal] / 255 - media[canal]) / desviacion[canal];
  }
  return new ort.Tensor('float32', valores, [1, 3, height, width]);
}

async function ejecutar(sesion: ort.InferenceSession, entrada: ort.Tensor): Promise<ort.Tensor> {
  return (await sesion.run({ [sesion.inputNames[0]]: entrada }))[sesion.outputNames[0]];
}

async function detectar(detector: ort.InferenceSession, foto: ImageBitmap): Promise<CajaTexto[]> {
  const escala = Math.min(1, LADO_DETECTOR / Math.max(foto.width, foto.height));
  // El detector pide lados múltiplos de 32.
  const ancho = Math.max(32, Math.round((foto.width * escala) / 32) * 32);
  const alto = Math.max(32, Math.round((foto.height * escala) / 32) * 32);
  const contexto = new OffscreenCanvas(ancho, alto).getContext('2d', { willReadFrequently: true })!;
  contexto.imageSmoothingQuality = 'high';
  contexto.drawImage(foto, 0, 0, ancho, alto);
  const mapa = await ejecutar(detector, tensorDe(contexto.getImageData(0, 0, ancho, alto), MEDIA_DETECTOR, DESVIACION_DETECTOR));
  const fx = foto.width / ancho;
  const fy = foto.height / alto;
  return cajasDe(mapa.data as Float32Array, ancho, alto).map(c => ({ ...c, cx: c.cx * fx, cy: c.cy * fy, largo: c.largo * fx, alto: c.alto * fy }));
}

async function reconocer(reconocedor: ort.InferenceSession, letras: string[], foto: ImageBitmap, caja: CajaTexto, estirado = 1) {
  const escala = ALTO_LINEA / caja.alto;
  const ancho = Math.max(16, Math.min(ANCHO_LINEA_MAXIMO, Math.round(caja.largo * escala * estirado)));
  const contexto = new OffscreenCanvas(ancho, ALTO_LINEA).getContext('2d', { willReadFrequently: true })!;
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, ancho, ALTO_LINEA);
  contexto.imageSmoothingQuality = 'high';
  // Lleva la caja, enderezada, a ocupar todo el recorte.
  contexto.translate(ancho / 2, ALTO_LINEA / 2);
  contexto.scale(ancho / caja.largo, escala);
  contexto.rotate(-caja.angulo);
  contexto.translate(-caja.cx, -caja.cy);
  contexto.drawImage(foto, 0, 0);
  const salida = await ejecutar(reconocedor, tensorDe(contexto.getImageData(0, 0, ancho, ALTO_LINEA), [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]));
  return decodificar(salida.data as Float32Array, salida.dims[1], letras);
}

async function leer(foto: ImageBitmap) {
  ort.env.wasm.wasmPaths = { wasm: `${RUTA}/ort-wasm-simd-threaded.wasm` };
  // Con más hilos haría falta aislar el origen, y eso rompería el inicio de sesión con Google.
  ort.env.wasm.numThreads = 1;
  const detector = await ort.InferenceSession.create(`${RUTA}/ppocrv5-det.onnx`);
  const cajas = await detectar(detector, foto);
  // El detector es el que más memoria pide: se suelta antes de cargar el reconocedor para que no se sumen.
  await detector.release();
  const [reconocedor, diccionario] = await Promise.all([
    ort.InferenceSession.create(`${RUTA}/ppocrv5-latin-rec.onnx`),
    fetch(`${RUTA}/ppocrv5-latin.txt`).then(r => (r.ok ? r.text() : Promise.reject(new Error('Sin diccionario')))),
  ]);
  // El índice 0 es el hueco entre letras y el último, el espacio.
  const letras = ['', ...diccionario.split(/\r?\n/).filter(Boolean), ' '];
  const trozos: TrozoLeido[] = [];
  for (const caja of cajas) {
    let leido = await reconocer(reconocedor, letras, foto, caja);
    if (leido.texto.includes('**')) {
      // Los asteriscos seguidos de un nombre enmascarado se funden al decodificar; con el recorte estirado se cuentan bien.
      const estirado = await reconocer(reconocedor, letras, foto, caja, 2);
      if (estirado.texto.includes('**')) leido = estirado;
    }
    if (leido.texto && leido.confianza >= CONFIANZA_MINIMA) trozos.push({ ...caja, texto: leido.texto });
  }
  return renglonesDe(trozos);
}

addEventListener('message', ({ data }: MessageEvent<ImageBitmap>) => {
  leer(data).then(
    lineas => postMessage({ lineas }),
    (error: unknown) => postMessage({ error: String(error) }),
  );
});
