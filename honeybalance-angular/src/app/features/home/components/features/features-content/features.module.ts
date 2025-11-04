import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeaturesContentComponent } from './features-content.component';

// Nota: Como FeaturesContentComponent es standalone, NO se declara en declarations.
// En su lugar, se importa en 'imports' y se re-exporta en 'exports'.

@NgModule({
  imports: [CommonModule, FeaturesContentComponent],
  exports: [FeaturesContentComponent],
})
export class FeaturesModule {}
