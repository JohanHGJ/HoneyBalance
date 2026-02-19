import { trigger, transition, style, animate, query, stagger } from '@angular/animations';

// Fade in rápido — sin translateY para que no haya delay visual al navegar
export const fadeInUp = trigger('fadeInUp', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('180ms ease-out', style({ opacity: 1 })),
  ]),
]);

// Scale in suave
export const scaleIn = trigger('scaleIn', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(0.97)' }),
    animate('200ms ease-out', style({ opacity: 1, transform: 'scale(1)' })),
  ]),
]);

// Stagger para listas (cards que aparecen progresivamente)
export const staggerFadeIn = trigger('staggerFadeIn', [
  transition('* => *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(12px)' }),
      stagger(50, [
        animate('250ms ease-out',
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
    animate('180ms ease-out', style({ opacity: 1 })),
  ]),
]);

// Animación de barras de progreso para distribución de gastos
export const progressBarExpense = trigger('progressBarExpense', [
  transition('* => *', [
    query('.expense-bar', [
      style({ width: '0%', opacity: 0 }),
      stagger(80, [
        animate('500ms ease-out',
          style({ width: '*', opacity: 1 })
        ),
      ]),
    ], { optional: true }),
  ]),
]);

// Animación de barras de progreso para metas
export const progressBarGoal = trigger('progressBarGoal', [
  transition('* => *', [
    query('.goal-progress-bar', [
      style({ width: '0%', opacity: 0 }),
      stagger(100, [
        animate('500ms ease-out',
          style({ width: '*', opacity: 1 })
        ),
      ]),
    ], { optional: true }),
  ]),
]);
