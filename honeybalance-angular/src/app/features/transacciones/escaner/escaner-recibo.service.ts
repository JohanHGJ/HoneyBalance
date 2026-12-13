import { Injectable } from '@angular/core';
import { interpretarQr, interpretarTexto, ReciboLeido } from './interpretar-recibo';

/** Carpeta del sitio con el motor de OCR, el idioma y el lector de QR: nada se pide a terceros. */
const RUTA = '/ocr';
const LADO_MAXIMO = 2000;

/** Lee una foto de factura o recibo en el propio dispositivo: la imagen no sale del navegador ni se guarda. */
@Injectable({ providedIn: 'root' })
export class EscanerReciboService {
  async leer(archivo: Blob): Promise<ReciboLeido> {
    const lienzo = await this.preparar(archivo);
    // Un fallo del lector de QR no impide leer el texto.
    const qr = await this.leerQr(lienzo).catch(() => null);
    const leido = interpretarTexto(await this.leerTexto(lienzo), this.hoy());
    if (!qr) return leido;
    // El QR trae los valores exactos de la factura: pesan más que lo leído por OCR.
    const exactos = Object.fromEntries(Object.entries(qr).filter(([, valor]) => valor !== undefined));
    return { ...leido, ...exactos };
  }

  private async preparar(archivo: Blob): Promise<HTMLCanvasElement> {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const contexto = lienzo.getContext('2d')!;
    // En gris y con más contraste el OCR lee mejor la letra fina de los tiquetes. Donde el navegador no admite filtros, la foto pasa tal cual.
    contexto.filter = 'grayscale(1) contrast(1.5)';
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    imagen.close();
    return lienzo;
  }

  private async leerQr(lienzo: HTMLCanvasElement): Promise<ReciboLeido | null> {
    const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
    prepareZXingModule({
      overrides: { locateFile: (nombre: string, prefijo: string) => (nombre.endsWith('.wasm') ? `${RUTA}/${nombre}` : prefijo + nombre) },
    });
    const codigos = await new BarcodeDetector({ formats: ['qr_code'] }).detect(lienzo);
    for (const codigo of codigos) {
      const leido = interpretarQr(codigo.rawValue);
      if (leido) return leido;
    }
    return null;
  }

  // ponytail: un worker por foto; reutilizarlo si se llega a escanear varias seguidas.
  private async leerTexto(lienzo: HTMLCanvasElement): Promise<string> {
    // tesseract.js es CommonJS: al importarlo de forma diferida sus funciones llegan dentro de default.
    const { createWorker, OEM } = (await import('tesseract.js')).default;
    const worker = await createWorker('spa', OEM.LSTM_ONLY, {
      workerPath: `${RUTA}/worker.min.js`,
      corePath: RUTA,
      langPath: RUTA,
    });
    try {
      return (await worker.recognize(lienzo)).data.text;
    } finally {
      await worker.terminate();
    }
  }

  private hoy(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
