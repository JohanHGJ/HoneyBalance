import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fadeInUp } from '../../../../shared/animations';
import { LucideAngularModule, TrendingUp, Receipt, Package } from 'lucide-angular';

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  animations: [fadeInUp],
  template: `
    <section id="features" class="min-h-[100vh] flex items-center py-20 bg-[#1C1C1C]">
      <div class="container mx-auto px-4 md:px-8 lg:px-24">
        <div [@fadeInUp] class="text-center mb-16">
          <h2 class="text-2xl md:text-3xl font-bold text-[#F9F9F9] mb-4">¿Qué es HoneyBalance?</h2>
          <p class="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Una plataforma diseñada para simplificar la gestión financiera de pequeños negocios y
            emprendimientos caseros.
          </p>
        </div>

        <div class="grid md:grid-cols-3 gap-8">
          <div
            class="bg-[#0F0F0F] rounded-2xl p-8 border border-[#F9F9F9]/10 hover:shadow-xl hover:shadow-[#FFD8A9]/10 transition-all"
          >
            <div class="w-12 h-12 rounded-lg bg-[#FFD8A9]/15 flex items-center justify-center mb-4">
              <lucide-icon [img]="TrendingUp" class="w-7 h-7 text-[#FFD8A9]"></lucide-icon>
            </div>
            <h3 class="text-[#F9F9F9] mb-2 font-semibold">Control de ventas</h3>
            <p class="text-[#F9F9F9]/80">
              Registra y visualiza tus ventas diarias de forma simple y rápida.
            </p>
          </div>
          <div
            class="bg-[#0F0F0F] rounded-2xl p-8 border border-[#F9F9F9]/10 hover:shadow-xl hover:shadow-[#FFD8A9]/10 transition-all"
          >
            <div class="w-12 h-12 rounded-lg bg-[#FFD8A9]/15 flex items-center justify-center mb-4">
              <lucide-icon [img]="Receipt" class="w-7 h-7 text-[#FFD8A9]"></lucide-icon>
            </div>
            <h3 class="text-[#F9F9F9] mb-2 font-semibold">Registro de gastos</h3>
            <p class="text-[#F9F9F9]/80">
              Mantén un seguimiento claro de todos tus gastos operativos.
            </p>
          </div>
          <div
            class="bg-[#0F0F0F] rounded-2xl p-8 border border-[#F9F9F9]/10 hover:shadow-xl hover:shadow-[#FFD8A9]/10 transition-all"
          >
            <div class="w-12 h-12 rounded-lg bg-[#FFD8A9]/15 flex items-center justify-center mb-4">
              <lucide-icon [img]="Package" class="w-7 h-7 text-[#FFD8A9]"></lucide-icon>
            </div>
            <h3 class="text-[#F9F9F9] mb-2 font-semibold">Gestión de inventario</h3>
            <p class="text-[#F9F9F9]/80">Control básico y efectivo de tu stock y productos.</p>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class FeaturesComponent {
  readonly TrendingUp = TrendingUp;
  readonly Receipt = Receipt;
  readonly Package = Package;
}
