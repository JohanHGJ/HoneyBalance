export const GOAL_ICONS: Record<string, string> = {
  'Fondo de emergencia': 'shield',
  'Vacaciones Europa':   'plane',
  'Nuevo MacBook':       'monitor',
  'Enganche depa':       'home',
};

export const DEFAULT_GOAL_ICON = 'shield';

export function getGoalIcon(nombre: string): string {
  return GOAL_ICONS[nombre] ?? DEFAULT_GOAL_ICON;
}
