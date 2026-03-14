import { trigger, transition, style, animate, query, stagger, state } from '@angular/animations';

/** Fade + slide vertical (entrada/salida) */
export const fadeSlide = trigger('fadeSlide', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(16px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [
    animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(16px)' })),
  ]),
]);

/** Slide horizontal desde la derecha */
export const slideIn = trigger('slideIn', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateX(24px)' }),
    animate('300ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
  ]),
  transition(':leave', [
    animate('200ms ease-in', style({ opacity: 0, transform: 'translateX(-24px)' })),
  ]),
]);

/** Collapse vertical (expand/collapse) */
export const collapse = trigger('collapse', [
  state('void', style({ height: '0', opacity: 0, overflow: 'hidden' })),
  state('*', style({ height: '*', opacity: 1, overflow: 'hidden' })),
  transition('void <=> *', [animate('250ms ease-out')]),
]);

/** Stagger fade para listas */
export const staggerFade = trigger('staggerFade', [
  transition('* => *', [
    query(
      ':enter',
      [
        style({ opacity: 0, transform: 'translateY(12px)' }),
        stagger(60, [animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))]),
      ],
      { optional: true },
    ),
  ]),
]);

/** Crecimiento de barra (ancho de 0% a valor real) */
export const barGrow = trigger('barGrow', [
  transition(':enter', [
    style({ width: '0%', opacity: 0 }),
    animate('400ms ease-out', style({ width: '*', opacity: 1 })),
  ]),
]);
