import { Component, output, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  trigger,
  transition,
  style,
  animate,
  state,
  AnimationEvent,
} from '@angular/animations';

const backdropAnim = trigger('backdropAnim', [
  transition(':enter', [
    style({ opacity: 0 }),
    animate('200ms ease-out', style({ opacity: 1 })),
  ]),
  transition(':leave', [
    animate('150ms ease-in', style({ opacity: 0 })),
  ]),
]);

const actionAnim = trigger('actionAnim', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(12px) scale(0.9)' }),
    animate(
      '200ms {{ delay }}ms cubic-bezier(0.34, 1.56, 0.64, 1)',
      style({ opacity: 1, transform: 'translateY(0) scale(1)' })
    ),
  ], { params: { delay: 0 } }),
  transition(':leave', [
    animate(
      '140ms {{ delay }}ms ease-in',
      style({ opacity: 0, transform: 'translateY(8px) scale(0.92)' })
    ),
  ], { params: { delay: 0 } }),
]);

const iconRotate = trigger('iconRotate', [
  state('closed', style({ transform: 'rotate(0deg)' })),
  state('open',   style({ transform: 'rotate(180deg)' })),
  transition('closed <=> open', animate('200ms cubic-bezier(0.4, 0, 0.2, 1)')),
]);

const labelAnim = trigger('labelAnim', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateX(12px)' }),
    animate(
      '180ms {{ delay }}ms ease-out',
      style({ opacity: 1, transform: 'translateX(0)' })
    ),
  ], { params: { delay: 0 } }),
  transition(':leave', [
    animate('100ms ease-in', style({ opacity: 0, transform: 'translateX(8px)' })),
  ]),
]);

export interface FabAction {
  id: string;
  label: string;
  color: string;
  icon: string; // SVG path d attribute
  actionDelay: number;
  labelDelay: number;
}

@Component({
  selector: 'app-fab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './fab.component.html',
  styleUrl: './fab.component.scss',
  animations: [backdropAnim, actionAnim, iconRotate, labelAnim],
})
export class FabComponent {
  navigate = output<string>();
  fabStateChange = output<boolean>();

  fabOpen = signal<boolean>(false);

  readonly actions: FabAction[] = [
    {
      id: 'transaction',
      label: 'Nueva Transacción',
      color: '#10B981',
      icon: 'M12 4v16m8-8H4',
      actionDelay: 150,
      labelDelay: 250,
    },
    {
      id: 'report',
      label: 'Generar Reporte',
      color: '#FFD8A9',
      icon: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
      actionDelay: 0,
      labelDelay: 100,
    },
  ];

  toggle(): void {
    const next = !this.fabOpen();
    this.fabOpen.set(next);
    this.fabStateChange.emit(next);
  }

  close(): void {
    this.fabOpen.set(false);
    this.fabStateChange.emit(false);
  }

  onAction(id: string): void {
    this.close();
    this.navigate.emit(id);
  }
}
