import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CtaSectionContentComponent } from './cta-section-content.component';

// Wrapper NgModule para contexts que aún usan módulos.
// Nota: Al ser un componente standalone, se importa y exporta en 'imports/exports', no en 'declarations'.

@NgModule({
  imports: [CommonModule, CtaSectionContentComponent],
  exports: [CtaSectionContentComponent]
})
export class CtaSectionModule {}
