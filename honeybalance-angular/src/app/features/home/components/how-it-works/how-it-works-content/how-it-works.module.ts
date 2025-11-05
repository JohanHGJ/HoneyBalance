import { NgModule } from '@angular/core';
import { HowItWorksContentComponent } from './how-it-works-content.component';

// Wrapper opcional para proyectos basados en NgModule.
// Nota: El componente es standalone; no se declara, se importa y se reexporta.
@NgModule({
  imports: [HowItWorksContentComponent],
  exports: [HowItWorksContentComponent],
})
export class HowItWorksModule {}
