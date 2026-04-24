export interface TourStep {
  titulo: string;
  descripcion: string;
  color: string;
  iconName: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    titulo: 'Conoce tu situación real',
    descripcion:
      'Mi Resumen te responde en segundos: ¿cuánto tengo?, ¿cuánto gané?, ¿cuánto gasté? y ¿estoy ahorrando?',
    color: '#FFD8A9',
    iconName: 'layout-dashboard',
  },
  {
    titulo: 'Controla tus gastos',
    descripcion:
      'Revisa cada movimiento y filtra por categoría. Así sabrás exactamente en qué se va tu dinero cada mes.',
    color: '#10B981',
    iconName: 'credit-card',
  },
  {
    titulo: 'Tus datos, siempre sincronizados',
    descripcion:
      'Todo lo que registres en Mis Gastos se refleja automáticamente en tu Dashboard: KPIs, gráfica y transacciones recientes.',
    color: '#8B5CF6',
    iconName: 'refresh-cw',
  },
];
