export interface RegistroGuardado {
  id: string;
  fecha: string;
  titulo: string;
  subtitulo?: string;
  valorPrincipal: string;
  etiqueta?: string;
  tipoPlantilla?: 'predeterminada' | 'personalizada';
  datos: Record<string, unknown>;
}
