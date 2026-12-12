import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

type ButtonSize = 'default' | 'sm' | 'lg';
type ButtonVariant = 'default' | 'primary' | 'secondary' | 'ghost';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [class]="buttonClasses"
      [disabled]="disabled"
      (click)="handleClick($event)"
    >
      <ng-content></ng-content>
    </button>
  `,
  styles: [`
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 0.5rem;
      font-weight: 500;
      transition: all 0.15s ease-out;
      cursor: pointer;
      border: none;
    }

    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    button:focus-visible {
      outline: none;
      box-shadow: 0 0 0 3px rgba(255, 216, 169, 0.3);
    }

    .btn-default {
      padding: 0.5rem 1rem;
      font-size: 0.875rem;
    }

    .btn-sm {
      padding: 0.375rem 0.75rem;
      font-size: 0.875rem;
    }

    .btn-lg {
      padding: 0.75rem 3rem;
      font-size: 1.125rem;
    }
  `]
})
export class ButtonComponent {
  @Input() size: ButtonSize = 'default';
  @Input() variant: ButtonVariant = 'default';
  @Input() disabled: boolean = false;
  @Input() className: string = '';
  @Output() clicked = new EventEmitter<MouseEvent>();

  get buttonClasses(): string {
    const sizeClass = `btn-${this.size}`;
    return `${sizeClass} ${this.className}`.trim();
  }

  handleClick(event: MouseEvent): void {
    if (!this.disabled) {
      this.clicked.emit(event);
    }
  }
}
