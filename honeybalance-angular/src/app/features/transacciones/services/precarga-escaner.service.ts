import { Injectable } from '@angular/core';

const RUTA = '/ocr';
const CABECERA_WASM = [0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10];
const admite = (instrucciones: number[]): boolean => WebAssembly.validate(new Uint8Array([...CABECERA_WASM, ...instrucciones]));

/**
 * Variante del motor que tesseract.js pedirá en este navegador. Repite la detección que hace su worker
 * (wasm-feature-detect: SIMD relajado, SIMD o ninguno) para descargar una sola de las tres.
 */
export function motorDeEsteNavegador(): string {
  if (admite([15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11])) return 'tesseract-core-relaxedsimd-lstm.wasm.js';
  if (admite([10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])) return 'tesseract-core-simd-lstm.wasm.js';
  return 'tesseract-core-lstm.wasm.js';
}

/** Deja guardado el lector de comprobantes para poder escanear sin conexión sin haberlo usado antes. */
@Injectable({ providedIn: 'root' })
export class PrecargaEscanerService {
  private hecha = false;

  /**
   * Pide los archivos del lector cuando el navegador está ocioso. Las peticiones pasan por el service worker,
   * que guarda lo que le falte y responde desde su copia lo que ya tenga: solo la primera vez se usa la red.
   */
  precargar(): void {
    const sw = navigator.serviceWorker;
    const ahorroDeDatos = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (this.hecha || !sw || ahorroDeDatos || !navigator.onLine) return;
    if (!sw.controller) {
      // En la primera visita el service worker aún se está instalando; sin él la descarga no quedaría guardada.
      sw.addEventListener('controllerchange', () => this.precargar(), { once: true });
      return;
    }
    this.hecha = true;
    const cuandoOcioso = window.requestIdleCallback ?? ((tarea: () => void) => setTimeout(tarea, 2000));
    cuandoOcioso(async () => {
      for (const archivo of ['worker.min.js', motorDeEsteNavegador(), 'spa.traineddata.gz', 'zxing_reader.wasm']) {
        // El contenido no hace falta aquí: se suelta para no retenerlo en memoria.
        await fetch(`${RUTA}/${archivo}`).then((respuesta) => respuesta.body?.cancel(), () => undefined);
      }
    });
  }
}
