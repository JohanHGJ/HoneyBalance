export interface RegistroGuardado {
  id: string;
  fecha: string;
  titulo: string;
  subtitulo?: string;
  valorPrincipal: string;
  etiqueta?: string;
  datos: Record<string, unknown>;
}
