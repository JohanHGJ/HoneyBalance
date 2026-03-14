export type CategoriaSuscripcion =
  | 'Streaming'
  | 'Música'
  | 'Productividad'
  | 'IA'
  | 'Diseño'
  | 'Educación'
  | 'Gaming'
  | 'Almacenamiento'
  | 'Salud';

export interface PresetSuscripcion {
  nombre: string;
  monto: number;
  frecuencia: 'mensual' | 'anual';
  categoria: CategoriaSuscripcion;
}

export const SUSCRIPCIONES_PRESETS: PresetSuscripcion[] = [
  { nombre: 'Disney+', monto: 27900, frecuencia: 'mensual', categoria: 'Streaming' },
  { nombre: 'Prime Video', monto: 19900, frecuencia: 'mensual', categoria: 'Streaming' },
  { nombre: 'Max (HBO)', monto: 20900, frecuencia: 'mensual', categoria: 'Streaming' },
  { nombre: 'Netflix', monto: 33900, frecuencia: 'mensual', categoria: 'Streaming' },
  { nombre: 'Spotify', monto: 16900, frecuencia: 'mensual', categoria: 'Música' },
  { nombre: 'Apple Music', monto: 16900, frecuencia: 'mensual', categoria: 'Música' },
  { nombre: 'Microsoft 365', monto: 22500, frecuencia: 'mensual', categoria: 'Productividad' },
  { nombre: 'Adobe CC', monto: 95000, frecuencia: 'mensual', categoria: 'Diseño' },
  { nombre: 'ChatGPT Plus', monto: 79900, frecuencia: 'mensual', categoria: 'IA' },
  { nombre: 'Figma', monto: 48000, frecuencia: 'mensual', categoria: 'Diseño' },
  { nombre: 'Duolingo Plus', monto: 38000, frecuencia: 'mensual', categoria: 'Educación' },
  { nombre: 'Coursera Plus', monto: 199000, frecuencia: 'mensual', categoria: 'Educación' },
  { nombre: 'Xbox Game Pass', monto: 44900, frecuencia: 'mensual', categoria: 'Gaming' },
  { nombre: 'PlayStation Plus', monto: 35000, frecuencia: 'mensual', categoria: 'Gaming' },
  { nombre: 'Google One', monto: 5800, frecuencia: 'mensual', categoria: 'Almacenamiento' },
  { nombre: 'iCloud+', monto: 3900, frecuencia: 'mensual', categoria: 'Almacenamiento' },
  { nombre: 'Dropbox', monto: 39900, frecuencia: 'mensual', categoria: 'Almacenamiento' },
  { nombre: 'YouTube Premium', monto: 22900, frecuencia: 'mensual', categoria: 'Streaming' },
];
