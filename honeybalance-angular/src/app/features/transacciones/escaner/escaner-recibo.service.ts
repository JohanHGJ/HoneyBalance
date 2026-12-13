import { Injectable } from '@angular/core';
import { completar, interpretarQr, interpretarTexto, leFalta, LineaOcr, ReciboLeido } from './interpretar-recibo';
import { admiteLectorPrincipal } from './lector-ppocr';

/** Carpeta del sitio con el lector de respaldo, su idioma y el lector de QR: nada se pide a terceros. */
const RUTA = '/ocr';
const LADO_MAXIMO = 2000;
/** Una captura más pequeña que esto es una miniatura, como las reenviadas por chat: se amplía para que la letra tenga cuerpo. */
const LADO_PEQUENO = 1000;
const AMPLIACION = 3;
const ESPERA_MS = 90_000;
/** Lo que se espera al lector principal antes de pasar al de respaldo; en un teléfono lento tarda unos diez segundos. */
const ESPERA_PRINCIPAL_MS = 40_000;
const ESPERA_QR_MS = 10_000;
/** Confianza media por debajo de la cual lo leído es ruido: una foto acostada, movida o sin texto. */
const CONFIANZA_MINIMA = 60;

/** imagen: el archivo no se pudo abrir como foto. motor: el lector no cargó. lectura: el lector falló con esta foto. tiempo: tardó demasiado. */
export type FalloEscaner = 'imagen' | 'motor' | 'lectura' | 'tiempo';

export class ErrorEscaner extends Error {
  constructor(readonly fallo: FalloEscaner, causa?: unknown) {
    super(`Escáner: ${fallo}`, { cause: causa });
  }
}

function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let reloj: ReturnType<typeof setTimeout>;
  const limite = new Promise<never>((_, falla) => {
    reloj = setTimeout(() => falla(new ErrorEscaner('tiempo')), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}

/** Lee una foto de factura, recibo o comprobante en el propio dispositivo: la imagen no sale del navegador ni se guarda. */
@Injectable({ providedIn: 'root' })
export class EscanerReciboService {
  /** Rechaza siempre con un ErrorEscaner, para que quien llama elija el mensaje. */
  async leer(archivo: Blob): Promise<ReciboLeido> {
    const { lienzo, miniatura } = await this.preparar(archivo).catch(causa => {
      throw new ErrorEscaner('imagen', causa);
    });
    // Un fallo o una demora del lector de QR no impide leer el texto.
    const qr = await conLimite(this.leerQr(lienzo), ESPERA_QR_MS).catch(() => null);
    const leido = await conLimite(this.leerTexto(lienzo, miniatura), ESPERA_MS);
    if (!qr) return leido;
    // El QR trae los valores exactos de la factura: pesan más que lo leído por OCR.
    const exactos = Object.fromEntries(Object.entries(qr).filter(([, valor]) => valor !== undefined));
    return { ...leido, ...exactos };
  }

  private async preparar(archivo: Blob): Promise<{ lienzo: HTMLCanvasElement; miniatura: boolean }> {
    // Hay fotos que createImageBitmap rechaza y la etiqueta de imagen sí abre.
    const imagen = await createImageBitmap(archivo).catch(() => this.abrirComoEtiqueta(archivo));
    if (!imagen.width || !imagen.height) throw new Error('Imagen vacía');
    const lado = Math.max(imagen.width, imagen.height);
    const miniatura = lado < LADO_PEQUENO;
    const escala = Math.min(miniatura ? AMPLIACION : 1, LADO_MAXIMO / lado);
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const contexto = lienzo.getContext('2d', { willReadFrequently: true })!;
    // Sobre blanco, para que una imagen con transparencia no quede con fondo negro.
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    if ('close' in imagen) imagen.close();
    return { lienzo, miniatura };
  }

  private async abrirComoEtiqueta(archivo: Blob): Promise<HTMLImageElement> {
    const imagen = new Image();
    imagen.src = URL.createObjectURL(archivo);
    try {
      await imagen.decode();
      return imagen;
    } finally {
      URL.revokeObjectURL(imagen.src);
    }
  }

  /**
   * Pinta en el lienzo la foto en gris y realzada. Se hace píxel a píxel porque Safari ignora los filtros del lienzo.
   * Con más contraste el OCR lee mejor la letra fina; al oscurecer los tonos medios sobreviven las etiquetas en gris claro
   * de los comprobantes, que el contraste borra, a cambio de leer peor los tiquetes de papel.
   */
  private realzar(lienzo: HTMLCanvasElement, original: ImageData, oscurecer: boolean): void {
    const datos = new ImageData(new Uint8ClampedArray(original.data), original.width, original.height);
    const p = datos.data;
    for (let i = 0; i < p.length; i += 4) {
      const gris = p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722;
      p[i] = p[i + 1] = p[i + 2] = oscurecer ? (gris * gris) / 255 : (gris - 128) * 1.5 + 128;
    }
    lienzo.getContext('2d')!.putImageData(datos, 0, 0);
  }

  private async leerQr(lienzo: HTMLCanvasElement): Promise<ReciboLeido | null> {
    const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
    prepareZXingModule({
      overrides: { locateFile: (nombre: string, prefijo: string) => (nombre.endsWith('.wasm') ? `${RUTA}/${nombre}` : prefijo + nombre) },
    });
    const codigos = await new BarcodeDetector({ formats: ['qr_code'] }).detect(lienzo);
    // Un QR leído como texto solo aporta ruido: se tapa antes del OCR.
    const contexto = lienzo.getContext('2d')!;
    contexto.fillStyle = '#fff';
    for (const { boundingBox: caja } of codigos) contexto.fillRect(caja.x, caja.y, caja.width, caja.height);
    for (const codigo of codigos) {
      const leido = interpretarQr(codigo.rawValue);
      if (leido) return leido;
    }
    return null;
  }

  private async leerTexto(lienzo: HTMLCanvasElement, miniatura: boolean): Promise<ReciboLeido> {
    // Si el lector principal no es para este dispositivo, no arranca o se demora, lee el de respaldo sin avisar.
    const lineas = admiteLectorPrincipal() ? await this.leerConPrincipal(lienzo).catch(() => null) : null;
    return lineas ? interpretarTexto(lineas.map(l => l.text).join('\n'), this.hoy(), lineas) : this.leerConRespaldo(lienzo, miniatura);
  }

  /** PP-OCRv5 sobre ONNX Runtime: lee la foto en color, sin realce, y devuelve los renglones con la caja de cada trozo. */
  private async leerConPrincipal(lienzo: HTMLCanvasElement): Promise<LineaOcr[]> {
    const foto = await createImageBitmap(lienzo);
    const worker = new Worker(new URL('./lector-ppocr.worker', import.meta.url), { type: 'module' });
    try {
      const respuesta = new Promise<LineaOcr[]>((listo, falla) => {
        worker.onmessage = ({ data }: MessageEvent<{ lineas?: LineaOcr[]; error?: string }>) => (data.lineas ? listo(data.lineas) : falla(new Error(data.error)));
        worker.onerror = falla;
      });
      worker.postMessage(foto, [foto]);
      return await conLimite(respuesta, ESPERA_PRINCIPAL_MS);
    } finally {
      // Un worker por foto: al terminarlo el teléfono recupera la memoria de los modelos.
      worker.terminate();
    }
  }

  // ponytail: un worker por foto; crearlo con el motor ya descargado cuesta menos de medio segundo y así no retiene memoria en el teléfono.
  private async leerConRespaldo(lienzo: HTMLCanvasElement, miniatura: boolean): Promise<ReciboLeido> {
    const worker = await this.crearWorker().catch(causa => {
      throw new ErrorEscaner('motor', causa);
    });
    const original = lienzo.getContext('2d')!.getImageData(0, 0, lienzo.width, lienzo.height);
    const pasada = async (oscurecer: boolean) => {
      this.realzar(lienzo, original, oscurecer);
      const { data } = await worker.recognize(lienzo, {}, { blocks: true });
      const lineas: LineaOcr[] = (data.blocks ?? []).flatMap(bloque => bloque.paragraphs.flatMap(parrafo => parrafo.lines));
      return interpretarTexto(data.confidence < CONFIANZA_MINIMA ? '' : data.text, this.hoy(), lineas);
    };
    try {
      // La miniatura se lee de una vez oscurecida; a la captura normal solo se le da la segunda pasada si a la primera le faltó el nombre o el monto.
      const leido = await pasada(miniatura);
      return miniatura || !leFalta(leido) ? leido : completar(leido, await pasada(true));
    } catch (causa) {
      throw new ErrorEscaner('lectura', causa);
    } finally {
      await worker.terminate().catch(() => undefined);
    }
  }

  private async crearWorker() {
    // tesseract.js es CommonJS: al importarlo de forma diferida sus funciones llegan dentro de default.
    const { createWorker, OEM } = (await import('tesseract.js')).default;
    // Si el idioma no carga, tesseract.js avisa por errorHandler y deja createWorker sin resolver.
    return new Promise<Awaited<ReturnType<typeof createWorker>>>((listo, falla) => {
      createWorker('spa', OEM.LSTM_ONLY, {
        workerPath: `${RUTA}/worker.min.js`,
        corePath: RUTA,
        langPath: RUTA,
        errorHandler: falla,
      }).then(listo, falla);
    });
  }

  private hoy(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
