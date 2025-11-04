import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp } from '../../../../shared/animations';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [CommonModule],
  animations: [fadeInUp],
  template: `
    <section class="min-h-[100vh] flex items-center py-20 bg-[#1C1C1C]">
      <div class="container mx-auto px-4 md:px-8 lg:px-24">
        <div [@fadeInUp] class="text-center mb-12">
          <h2 class="text-2xl md:text-3xl font-bold text-[#F9F9F9] mb-4">¿Cómo funciona?</h2>
          <p class="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Sigue estos pasos y empieza a organizar tus finanzas sin complicaciones.
          </p>
        </div>
        <div class="grid md:grid-cols-3 gap-8">
          <div class="bg-[#0F0F0F] rounded-xl p-6 border border-[#F9F9F9]/10">
            <div class="text-[#FFD8A9] font-bold mb-2">Paso 1</div>
            <h3 class="text-[#F9F9F9] font-semibold mb-2">Registra tus ventas</h3>
            <p class="text-[#F9F9F9]/75">
              Carga tus ventas diarias para ver tus ingresos claramente.
            </p>
          </div>
          <div class="bg-[#0F0F0F] rounded-xl p-6 border border-[#F9F9F9]/10">
            <div class="text-[#FFD8A9] font-bold mb-2">Paso 2</div>
            <h3 class="text-[#F9F9F9] font-semibold mb-2">Añade tus gastos</h3>
            <p class="text-[#F9F9F9]/75">Registra tus costos para entender mejor tus márgenes.</p>
          </div>
          <div class="bg-[#0F0F0F] rounded-xl p-6 border border-[#F9F9F9]/10">
            <div class="text-[#FFD8A9] font-bold mb-2">Paso 3</div>
            <h3 class="text-[#F9F9F9] font-semibold mb-2">Controla inventario</h3>
            <p class="text-[#F9F9F9]/75">Mantén tu stock actualizado para evitar pérdidas.</p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HowItWorksComponent {}
