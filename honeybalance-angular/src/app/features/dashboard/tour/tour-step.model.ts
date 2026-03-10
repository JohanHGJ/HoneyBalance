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
    titulo: 'Herramientas financieras',
    descripcion:
      '6 calculadoras especializadas: Presupuesto 50/30/20, Ahorro, Eliminador de Deudas, Gastos Hormiga, Fondo de Emergencia y Suscripciones. Todo guardado en tu dispositivo.',
    color: '#F59E0B',
    // Layers
    icon: `<path d="m12.83 2.18a2 2 0 0 0-1.66 0l-8.57 3.9a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/>
           <path d="m6.08 9.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"/>
           <path d="m6.08 14.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"/>`,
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
    titulo: 'Ahorra con propósito',
    descripcion:
      'Crea metas de ahorro y ve tu progreso en tiempo real. Aporta dinero directamente desde la app.',
    color: '#8B5CF6',
    // PiggyBank
    icon: `<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2z"/>
           <path d="M2 9v1a2 2 0 0 0 2 2h1"/>
           <path d="M12 6h.01"/>`,
  },
];
