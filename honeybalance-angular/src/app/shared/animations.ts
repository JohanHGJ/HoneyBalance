import { trigger, transition, style, animate, query, stagger } from '@angular/animations';

// Fade in con slide desde abajo - lento y profesional
export const fadeInUp = trigger('fadeInUp', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(30px)' }),
    animate('800ms cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

// Scale in suave
export const scaleIn = trigger('scaleIn', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.95)' }),
    animate('600ms cubic-bezier(0.35, 0, 0.25, 1)', style({ opacity: 1, transform: 'scale(1)' })),
  ]),
]);

// Stagger para listas (cards que aparecen progresivamente)
export const staggerFadeIn = trigger('staggerFadeIn', [
  transition('* => *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(20px)' }),
      stagger(120, [
        animate('700ms cubic-bezier(0.35, 0, 0.25, 1)', 
          style({ opacity: 1, transform: 'translateY(0)' })
        ),
      ]),
    ], { optional: true }),
  ]),
]);

// Fade in simple para elementos generales
export const fadeIn = trigger('fadeIn', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('600ms ease-out', style({ opacity: 1 })),
  ]),
]);

// Animación de barras de progreso para distribución de gastos (0.1s stagger)
export const progressBarExpense = trigger('progressBarExpense', [
  transition('* => *', [
    query('.expense-bar', [
      style({ width: '0%', opacity: 0 }),
      stagger(100, [
        animate('800ms ease-out',
          style({ width: '*', opacity: 1 })
        ),
      ]),
    ], { optional: true }),
  ]),
]);

// Animación de barras de progreso para metas (0.15s stagger)
export const progressBarGoal = trigger('progressBarGoal', [
  transition('* => *', [
    query('.goal-progress-bar', [
      style({ width: '0%', opacity: 0 }),
      stagger(150, [
        animate('800ms ease-out',
          style({ width: '*', opacity: 1 })
        ),
      ]),
    ], { optional: true }),
  ]),
]);
