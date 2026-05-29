import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-landing-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="relative z-10 border-t border-white/5 py-12 px-6">
      <div class="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div class="text-center md:text-left">
          <p class="text-[#f6c667] font-bold text-xl tracking-tight">HoneyBalance</p>
          <p class="text-gray-500 text-sm mt-1">Finanzas simples, decisiones inteligentes.</p>
        </div>
        <div class="flex flex-col items-center md:items-end gap-2">
          <p class="text-gray-600 text-xs">© 2025 HoneyBalance. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  `,
})
export class LandingFooterComponent {}
