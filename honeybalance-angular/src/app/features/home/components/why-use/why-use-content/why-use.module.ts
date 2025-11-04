import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WhyUseContentComponent } from './why-use-content.component';

// Nota: WhyUseContentComponent es standalone, por lo que NO se declara.
// Se importa en 'imports' y se reexporta en 'exports' para facilitar su uso en módulos.

@NgModule({
  imports: [CommonModule, WhyUseContentComponent],
  exports: [WhyUseContentComponent],
})
export class WhyUseModule {}
