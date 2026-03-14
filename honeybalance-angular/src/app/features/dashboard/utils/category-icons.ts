export const CATEGORY_ICONS: Record<string, string> = {
  'Alimentación':    'utensils',
  'Transporte':      'car',
  'Casa / Renta':    'home',
  'Entretenimiento': 'gamepad-2',
  'Salud':           'heart-pulse',
  'Ropa':            'shopping-bag',
  'Educación':       'book-open',
  'Suscripciones':   'smartphone',
  'Ahorro':          'piggy-bank',
  'Deudas':          'credit-card',
  'Freelance':       'laptop',
  'Nómina':          'building-2',
  'Viajes':          'plane',
  'Tecnología':      'monitor',
};

export const DEFAULT_CATEGORY_ICON = 'dollar-sign';

export function getCategoryIcon(categoria: string): string {
  return CATEGORY_ICONS[categoria] ?? DEFAULT_CATEGORY_ICON;
}
