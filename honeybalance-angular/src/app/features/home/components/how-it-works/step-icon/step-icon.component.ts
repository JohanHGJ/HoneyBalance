import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-step-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Nuevos íconos SVG externos -->
    <img *ngIf="name === 'user'" src="/assets/icons/user.svg" width="64" height="64" alt="Usuario" />
    <img *ngIf="name === 'register'" src="/assets/icons/register.svg" width="64" height="64" alt="Registro" />
    <img *ngIf="name === 'view'" src="/assets/icons/view.svg" width="64" height="64" alt="Visualización" />
  `
})
export class StepIconComponent {
  @Input() name!: string;
}
