const cargas = new Map<string, Promise<void>>();

/** Inserta un script externo una sola vez; las llamadas siguientes reutilizan la misma carga. */
export function cargarScript(src: string): Promise<void> {
  let carga = cargas.get(src);
  if (!carga) {
    carga = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        // Se olvida el intento fallido para que abrir de nuevo el modal reintente.
        cargas.delete(src);
        script.remove();
        reject(new Error(`No se pudo cargar ${src}`));
      };
      document.head.appendChild(script);
    });
    cargas.set(src, carga);
  }
  return carga;
}

export const SCRIPT_GOOGLE_IDENTITY = 'https://accounts.google.com/gsi/client';
export const SCRIPT_RECAPTCHA = 'https://www.google.com/recaptcha/api.js';
