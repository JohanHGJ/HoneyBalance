import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp, scaleIn } from '../../../../shared/animations';

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [CommonModule],
  animations: [fadeInUp, scaleIn],
  template: `
    <section class="min-h-[100vh] flex items-center py-20 bg-[#0F0F0F]">
      <div class="container mx-auto px-4 md:px-8 lg:px-24">
        <div [@fadeInUp] class="text-center mb-12">
          <h2 class="text-2xl md:text-3xl font-bold text-[#F9F9F9] mb-4">Lo que dicen</h2>
          <p class="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Opiniones reales de quienes ya usan HoneyBalance.
          </p>
        </div>
        <div class="grid md:grid-cols-3 gap-6">
          <div [@scaleIn] class="bg-[#1C1C1C] rounded-2xl p-6 border border-[#F9F9F9]/10">
            <p class="text-[#F9F9F9]/85 mb-4">
              “Ahora entiendo mis números sin dedicar horas. ¡Justo lo que necesitaba!”
            </p>
            <div class="text-[#FFD8A9] font-semibold">María, Repostería casera</div>
          </div>
          <div [@scaleIn] class="bg-[#1C1C1C] rounded-2xl p-6 border border-[#F9F9F9]/10">
            <p class="text-[#F9F9F9]/85 mb-4">
              “Me ayudó a controlar gastos y aumentar mis ganancias.”
            </p>
            <div class="text-[#FFD8A9] font-semibold">Carlos, Taller de artesanías</div>
          </div>
          <div [@scaleIn] class="bg-[#1C1C1C] rounded-2xl p-6 border border-[#F9F9F9]/10">
            <p class="text-[#F9F9F9]/85 mb-4">
              “Sencillo y directo. No me pierdo con funciones innecesarias.”
            </p>
            <div class="text-[#FFD8A9] font-semibold">Luisa, Tienda online</div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class TestimonialsComponent {}
