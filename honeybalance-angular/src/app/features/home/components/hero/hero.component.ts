import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp, scaleIn } from '../../../../shared/animations';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule],
  animations: [fadeInUp, scaleIn],
  template: `
    <section id="hero" class="relative min-h-[80vh] flex items-center justify-center pt-20">
      <div class="absolute inset-0 overflow-hidden">
        <div class="absolute -top-10 -left-10 w-80 h-80 bg-[#FFD8A9]/10 rounded-full blur-3xl animate-pulse"></div>
        <div class="absolute -bottom-10 -right-10 w-96 h-96 bg-[#EBA94E]/10 rounded-full blur-3xl animate-[pulse_3s_ease-in-out_infinite]"></div>
      </div>
      <div class="container mx-auto px-4 md:px-8 lg:px-24 py-12 md:py-20 relative">
        <div [@fadeInUp] class="text-center">
          <h1 class="text-3xl md:text-5xl font-extrabold text-[#F9F9F9] mb-4">
            Finanzas simples, decisiones inteligentes
          </h1>
          <p class="text-[#F9F9F9]/80 max-w-2xl mx-auto mb-8">
            Organiza tus ingresos, gastos e inventario con facilidad. HoneyBalance simplifica tus números para que te enfoques en crecer.
          </p>
          <div class="flex items-center justify-center gap-4">
            <button class="bg-[#FFD8A9] text-[#0F0F0F] hover:bg-[#EBA94E] px-6 py-3 rounded-lg font-semibold transition-all hover:scale-105">
              Comenzar ahora
            </button>
            <button class="border border-[#FFD8A9] text-[#FFD8A9] hover:bg-[#FFD8A9]/10 px-6 py-3 rounded-lg transition-all hover:scale-105">
              Ver demo
            </button>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HeroComponent {}
