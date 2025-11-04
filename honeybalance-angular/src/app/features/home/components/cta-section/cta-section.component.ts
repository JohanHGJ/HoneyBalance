import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { scaleIn } from '../../../../shared/animations';

@Component({
  selector: 'app-cta-section',
  standalone: true,
  imports: [CommonModule],
  animations: [scaleIn],
  template: `
    <section class="min-h-[100vh] flex items-center py-20 bg-[#1C1C1C]">
      <div class="container mx-auto px-4 md:px-8 lg:px-24">
        <div
          [@scaleIn]
          class="bg-[#0F0F0F] rounded-2xl p-10 border border-[#F9F9F9]/10 text-center"
        >
          <h3 class="text-2xl md:text-3xl font-bold text-[#F9F9F9] mb-4">Empieza hoy mismo</h3>
          <p class="text-[#F9F9F9]/80 mb-8">
            Tu negocio merece claridad. Toma el control de tus finanzas ahora.
          </p>
          <button
            class="bg-[#FFD8A9] text-[#0F0F0F] hover:bg-[#EBA94E] px-8 py-3 rounded-lg font-semibold transition-all hover:scale-105"
          >
            Crear cuenta gratis
          </button>
        </div>
      </div>
    </section>
  `,
})
export class CtaSectionComponent {}
