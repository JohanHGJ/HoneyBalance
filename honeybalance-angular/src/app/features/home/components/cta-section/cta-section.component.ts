import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { scaleIn } from '../../../../shared/animations';
import { CtaSectionContentComponent } from './cta-section-content/cta-section-content.component';
import { MatDialog } from '@angular/material/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { RegisterModalComponent } from '../../../../layout/modals/register-modal/register-modal.component';

@Component({
  selector: 'app-cta-section',
  standalone: true,
  imports: [CommonModule, CtaSectionContentComponent],
  animations: [scaleIn],
  template: `
    <section class="relative pt-16 md:pt-20 pb-0 section-bg overflow-hidden" style="--section-bg-to:#18140E">
      <!-- Contenido presentacional -->
      <app-cta-section-content (registerClick)="handleRegister()"></app-cta-section-content>
    </section>
  `,
})
export class CtaSectionComponent {
  private dialog = inject(MatDialog);
  private overlay = inject(Overlay);

  handleRegister(): void {
    this.dialog.open(RegisterModalComponent, {
      panelClass: 'custom-dialog-container',
      width: '100%',
      maxWidth: '480px',
      scrollStrategy: this.overlay.scrollStrategies.block(),
      autoFocus: false,
      restoreFocus: false,
    });
  }
}
