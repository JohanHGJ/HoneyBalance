import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp } from '../../../../shared/animations';

@Component({
  selector: 'app-why-use',
  standalone: true,
  imports: [CommonModule],
  animations: [fadeInUp],
  template: `
    <section class="min-h-[100vh] flex items-center py-20 bg-[#0F0F0F]">
      <div class="container mx-auto px-4 md:px-8 lg:px-24">
        <div [@fadeInUp] class="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 class="text-2xl md:text-3xl font-bold text-[#F9F9F9] mb-4">
              ¿Por qué usar HoneyBalance?
            </h2>
            <p class="text-[#F9F9F9]/80 mb-4">
              Está pensado para emprendedores que buscan simplicidad sin sacrificar claridad
              financiera.
            </p>
            <ul class="space-y-3 text-[#F9F9F9]/90">
              <li class="flex items-start gap-3">
                <span class="mt-1 inline-block w-2.5 h-2.5 rounded-full bg-[#FFD8A9]"></span>
                Interfaz clara y enfocada en lo esencial.
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-1 inline-block w-2.5 h-2.5 rounded-full bg-[#FFD8A9]"></span>
                Datos clave a un vistazo para tomar decisiones.
              </li>
              <li class="flex items-start gap-3">
                <span class="mt-1 inline-block w-2.5 h-2.5 rounded-full bg-[#FFD8A9]"></span>
                Sin complicaciones: ventas, gastos e inventario.
              </li>
            </ul>
          </div>
          <div class="bg-[#1C1C1C] rounded-2xl p-8 border border-[#F9F9F9]/10">
            <div class="grid grid-cols-2 gap-4 text-center">
              <div class="p-6 rounded-xl bg-[#0F0F0F] border border-white/5">
                <div class="text-3xl font-bold text-[#FFD8A9]">60%</div>
                <div class="text-[#F9F9F9]/70">menos tiempo</div>
              </div>
              <div class="p-6 rounded-xl bg-[#0F0F0F] border border-white/5">
                <div class="text-3xl font-bold text-[#FFD8A9]">100%</div>
                <div class="text-[#F9F9F9]/70">datos claros</div>
              </div>
              <div class="p-6 rounded-xl bg-[#0F0F0F] border border-white/5">
                <div class="text-3xl font-bold text-[#FFD8A9]">24/7</div>
                <div class="text-[#F9F9F9]/70">disponible</div>
              </div>
              <div class="p-6 rounded-xl bg-[#0F0F0F] border border-white/5">
                <div class="text-3xl font-bold text-[#FFD8A9]">0</div>
                <div class="text-[#F9F9F9]/70">complicaciones</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class WhyUseComponent {}
