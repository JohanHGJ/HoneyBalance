import { Injectable } from '@angular/core';
import { interpretarQr, interpretarTexto, ReciboLeido } from './interpretar-recibo';

/** Carpeta del sitio con el motor de OCR, el idioma y el lector de QR: nada se pide a terceros. */
const RUTA = '/ocr';
const LADO_MAXIMO = 2000;
const ESPERA_MS = 90_000;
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
    const lienzo = await this.preparar(archivo).catch(causa => {
      throw new ErrorEscaner('imagen', causa);
    });
    // Un fallo o una demora del lector de QR no impide leer el texto.
    const qr = await conLimite(this.leerQr(lienzo), ESPERA_QR_MS).catch(() => null);
    this.realzar(lienzo);
    const leido = interpretarTexto(await conLimite(this.leerTexto(lienzo), ESPERA_MS), this.hoy());
    if (!qr) return leido;
    // El QR trae los valores exactos de la factura: pesan más que lo leído por OCR.
    const exactos = Object.fromEntries(Object.entries(qr).filter(([, valor]) => valor !== undefined));
    return { ...leido, ...exactos };
  }

  private async preparar(archivo: Blob): Promise<HTMLCanvasElement> {
    // Hay fotos que createImageBitmap rechaza y la etiqueta de imagen sí abre.
    const imagen = await createImageBitmap(archivo).catch(() => this.abrirComoEtiqueta(archivo));
    if (!imagen.width || !imagen.height) throw new Error('Imagen vacía');
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const contexto = lienzo.getContext('2d', { willReadFrequently: true })!;
    // Sobre blanco, para que una imagen con transparencia no quede con fondo negro.
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    if ('close' in imagen) imagen.close();
    return lienzo;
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

  /** En gris y con más contraste el OCR lee mejor la letra fina. Se hace píxel a píxel porque Safari ignora los filtros del lienzo. */
  private realzar(lienzo: HTMLCanvasElement): void {
    const contexto = lienzo.getContext('2d')!;
    const datos = contexto.getImageData(0, 0, lienzo.width, lienzo.height);
    const p = datos.data;
    for (let i = 0; i < p.length; i += 4) {
      p[i] = p[i + 1] = p[i + 2] = (p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722 - 128) * 1.5 + 128;
    }
    contexto.putImageData(datos, 0, 0);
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

  // ponytail: un worker por foto; crearlo con el motor ya descargado cuesta menos de medio segundo y así no retiene memoria en el teléfono.
  private async leerTexto(lienzo: HTMLCanvasElement): Promise<string> {
    const worker = await this.crearWorker().catch(causa => {
      throw new ErrorEscaner('motor', causa);
    });
    try {
      const { data } = await worker.recognize(lienzo);
      return data.confidence < CONFIANZA_MINIMA ? '' : data.text;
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
