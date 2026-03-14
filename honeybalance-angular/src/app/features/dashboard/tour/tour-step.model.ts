export interface TourStep {
  titulo: string;
  descripcion: string;
  color: string;
  icon: string; // SVG inner content (paths/rects)
}

export const TOUR_STEPS: TourStep[] = [
  {
    titulo: 'Conoce tu situación real',
    descripcion:
      'Mi Resumen te responde en segundos: ¿cuánto tengo?, ¿cuánto gané?, ¿cuánto gasté? y ¿estoy ahorrando?',
    color: '#FFD8A9',
    // LayoutDashboard
    icon: `<rect x="3" y="3" width="7" height="9" rx="1"/>
           <rect x="14" y="3" width="7" height="5" rx="1"/>
           <rect x="14" y="12" width="7" height="9" rx="1"/>
           <rect x="3" y="16" width="7" height="5" rx="1"/>`,
  },
  {
    titulo: 'Controla tus gastos',
    descripcion:
      'Revisa cada movimiento y filtra por categoría. Así sabrás exactamente en qué se va tu dinero cada mes.',
    color: '#10B981',
    // CreditCard
    icon: `<rect x="2" y="5" width="20" height="14" rx="2"/>
           <line x1="2" y1="10" x2="22" y2="10"/>`,
  },
  {
    titulo: 'Tus datos, siempre sincronizados',
    descripcion:
      'Todo lo que registres en Mis Gastos se refleja automáticamente en tu Dashboard: KPIs, gráfica y transacciones recientes.',
    color: '#8B5CF6',
    // RefreshCw
    icon: `<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74"/>
           <path d="M3 3v4h4"/>`,
  },
];
