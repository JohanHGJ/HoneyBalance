export interface PresetGastoHormiga {
  nombre: string;
  icono: string;
  montoUnitario: number;
  frecuenciaSemanal: number;
}

export const GASTOS_HORMIGA_PRESETS: PresetGastoHormiga[] = [
  { nombre: 'Café fuera', icono: 'coffee', montoUnitario: 5000, frecuenciaSemanal: 5 },
  { nombre: 'Almuerzo fuera', icono: 'utensils', montoUnitario: 15000, frecuenciaSemanal: 3 },
  { nombre: 'Domicilios delivery', icono: 'truck', montoUnitario: 12000, frecuenciaSemanal: 2 },
  { nombre: 'Snacks y dulces', icono: 'candy', montoUnitario: 3000, frecuenciaSemanal: 5 },
  { nombre: 'Streaming extra', icono: 'tv', montoUnitario: 5000, frecuenciaSemanal: 1 },
  { nombre: 'Transporte app', icono: 'car', montoUnitario: 12000, frecuenciaSemanal: 3 },
  { nombre: 'Cigarrillos', icono: 'cigarette', montoUnitario: 8000, frecuenciaSemanal: 5 },
  { nombre: 'Lotería / chances', icono: 'ticket', montoUnitario: 5000, frecuenciaSemanal: 2 },
  { nombre: 'Vending machine', icono: 'shopping-bag', montoUnitario: 3000, frecuenciaSemanal: 4 },
  { nombre: 'Apuestas online', icono: 'dice', montoUnitario: 10000, frecuenciaSemanal: 2 },
  { nombre: 'Recargas móvil', icono: 'smartphone', montoUnitario: 5000, frecuenciaSemanal: 1 },
  { nombre: 'Parqueo esporádico', icono: 'parking', montoUnitario: 6000, frecuenciaSemanal: 3 },
];
