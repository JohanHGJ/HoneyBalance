import { NgModule } from '@angular/core';
import { TestimonialsContentComponent } from './testimonials-content.component';

// Wrapper opcional para proyectos basados en NgModule.
// Nota: El componente es standalone; no se declara, se importa y se reexporta.
@NgModule({
  imports: [TestimonialsContentComponent],
  exports: [TestimonialsContentComponent],
})
export class TestimonialsModule {}
