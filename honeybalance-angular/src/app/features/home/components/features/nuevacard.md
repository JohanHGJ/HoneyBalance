Actúa como Senior Angular Developer. Implementa el cambio descrito: eliminar el hub visual antiguo y reemplazarlo por una instancia del CardComponent envuelta en la Floating3dDirective con floatIndex = 7. Mantén la UX y los valores de diseño exactos; adapta la implementación a patrones Angular (standalone, NgZone, OnPush, limpieza).

A continuación tienes TODO lo necesario: contrato, snippets listos para pegar, notas de rendimiento, CSS/Tailwind y checklist de QA.

Qué implementar (resumen)

Eliminar/retirar el antiguo Hub (PNG + breathing motion).

Añadir HUB_DATA (mock) como fuente para el Hub Card.

Renderizar una instancia de app-card con [extraClasses] y contenido proyectado (ng-content) que reproduzca la estructura DOM del nuevo Hub.

Envolver la card con la directiva appFloating3d → [floatIndex]="7".

Colocar todo dentro de un wrapper centrado con animación de entrada controlada por IntersectionObserver (clase .hub-entrance → .animate-in).

Asegurar z-index, sombras y bordes override mediante extraClasses/[ngClass].

Limpiar assets (eliminar honeyLogo.png si ya no se usa).

Contratos / supuestos previos

CardComponent ya existe y soporta:

@Input() icon?: string;
@Input() title?: string;
@Input() value?: string;
@Input() extraClasses?: string | string[];
// <ng-content> para contenido interior


Floating3dDirective ya existe y soporta:

@Input() floatIndex: number;
// usa requestAnimationFrame, runOutsideAngular y cancela en ngOnDestroy


Tailwind disponible. Si necesitas utilidades CSS adicionales, añade pequeño CSS en el componente o global.

Código: datos mock (copy/paste)
// dashboard.hub.data.ts
export interface HubRow { label: string; amount: string; type: 'income'|'expense'; highlighted: boolean; }
export interface HubBadge { icon: string; text: string; }
export interface HubData {
  title: string; value: string; icon: string; rows: HubRow[]; badge: HubBadge;
}

export const HUB_DATA: HubData = {
  title: 'HoneyBalance',
  value: '$6,300',
  icon: 'trending-up', // lucide icon name
  rows: [
    { label: 'Ingresos', amount: '+$24,500', type: 'income', highlighted: true },
    { label: 'Gastos', amount: '-$18,200', type: 'expense', highlighted: false }
  ],
  badge: { icon: 'arrow-up-right', text: 'Utilidad neta mensual' }
};

Código: Template (insertar en dashboard-preview-section.component.html)
<!-- Hub positioned wrapper -->
<div class="hub-position absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
  <!-- Entrance wrapper for intersection observer -->
  <div class="hub-entrance" #hubWrapper>
    <!-- Floating3D wrapper acts on the inner element -->
    <div appFloating3d [floatIndex]="7" class="will-change-transform" style="transform-style: preserve-3d;">
      <!-- Reusable CardComponent -->
      <app-card
        [icon]="hub.icon"
        [title]="hub.title"
        [value]="hub.value"
        [extraClasses]="hubExtraClasses">
        <!-- projected content -->
        <div class="flex-1 min-h-0 flex flex-col text-sm">
          <div class="space-y-1.5">
            <!-- Row 1 (highlighted) -->
            <div
              class="flex items-center justify-between text-xs p-1.5 bg-white/5 rounded border border-white/5"
              *ngIf="hub.rows[0] as r0">
              <span class="text-gray-300">{{ r0.label }}</span>
              <span class="font-mono text-[#22c55e]">{{ r0.amount }}</span>
            </div>

            <!-- Row 2 -->
            <div class="flex items-center justify-between text-xs p-1.5" *ngIf="hub.rows[1] as r1">
              <span class="text-gray-400">{{ r1.label }}</span>
              <span class="font-mono text-red-400">{{ r1.amount }}</span>
            </div>

            <!-- Separator -->
            <div class="h-px bg-white/10 my-1"></div>

            <!-- Badge -->
            <div class="flex items-center gap-2 bg-[#f6c667]/10 px-2 py-1.5 rounded-lg border border-[#f6c667]/20">
              <lucide-arrow-up-right [size]="14" class="text-[#f6c667]"></lucide-arrow-up-right>
              <span class="text-xs font-medium text-[#f6c667]">{{ hub.badge.text }}</span>
            </div>
          </div>
        </div>
      </app-card>
    </div>
  </div>
</div>

Código: Component TS (fragmento para dashboard-preview-section.component.ts)
@Component({
  standalone: true,
  selector: 'app-dashboard-preview-section',
  imports: [CommonModule, CardComponent, Floating3dDirective, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-preview-section.component.html'
})
export class DashboardPreviewSectionComponent implements AfterViewInit, OnDestroy {
  hub = HUB_DATA;
  hubExtraClasses = [
    'w-60', // width override
    'rounded-2xl',
    'p-5',
    'bg-[#111]/90', 'backdrop-blur-md',
    'border-[#f6c667]/20',
    'hover:border-[#f6c667]/40',
    'shadow-[0_0_60px_rgba(246,198,103,0.12)]'
  ];

  @ViewChild('hubWrapper', { static: true }) hubWrapper!: ElementRef<HTMLElement>;
  private observer?: IntersectionObserver;

  constructor(private ngZone: NgZone, private cd: ChangeDetectorRef) {}

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-in'); // add class to trigger CSS transition
            this.observer?.unobserve(entry.target);
            // if OnPush, re-enter Angular to mark view
            this.ngZone.run(() => this.cd.markForCheck());
          }
        });
      }, { threshold: 0.1 });
      this.observer.observe(this.hubWrapper.nativeElement);
    });
  }

  ngOnDestroy(): void {
    if (this.observer) { this.observer.disconnect(); }
  }
}

CSS / Tailwind helpers

Add this to global styles or component-scoped stylesheet (prefer Tailwind with @apply if configured, otherwise raw CSS):

/* If using plain CSS (component-level or global) */
.hub-entrance { opacity: 0; transform: scale(0.8); transition: opacity 0.6s ease-out, transform 0.6s ease-out; }
.hub-entrance.animate-in { opacity: 1; transform: scale(1); }

/* Optional: ensure inner transform from Floating3D does not conflict */
.hub-position { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 30; }

/* If you prefer Tailwind + plugin classes you can create utilities using @layer components */


Nota: uso animate-in por consistencia con resto de cards. No uses Angular Animations aquí ya que la pattern del proyecto usa IntersectionObserver + CSS classes.

Floating3dDirective recordatorio (implementación correcta)

Ejecutar RAF fuera de NgZone.runOutsideAngular().

Guardar start = Date.now() y rafId.

En cada frame:

const t = (Date.now() - start)/1000 + (floatIndex * 0.5);
const x = Math.sin(t) * 30;
const y = Math.cos(t * 1.2) * 20;
const rX = Math.sin(t * 0.8) * 10;
const rY = Math.sin(t * 0.6) * 15;
el.style.transform = `translate3d(${x}px, ${y}px, 0) rotateX(${rX}deg) rotateY(${rY}deg)`;


Host must set will-change: transform; transform-style: preserve-3d;.

Cancelar RAF en ngOnDestroy.

Pasos de migración / checklist de cambios en repo

Buscar y eliminar código del Hub antiguo (PNG logo, breathing motion, componentes/estilos que solo lo soportaban).

Añadir dashboard.hub.data.ts con HUB_DATA.

Insertar el template/TS snippets en DashboardPreviewSectionComponent.

Asegurar CardComponent exponga extraClasses o @Input() ngClass para overrides.

Verificar Floating3dDirective expone @Input() floatIndex.

Añadir CSS .hub-entrance / .animate-in en estilos globales o componente.

Ejecutar build & visual check en varias breakpoints.

Actualizar tests: eliminar tests que comprobaban el hub antiguo; añadir tests que la nueva card existe, que appFloating3d está presente y que la clase animate-in se aplica cuando entra en viewport.

Limpiar assets: eliminar honeyLogo.png si ya no se usa.

Tests sugeridos (unit / e2e)

Unit:

DashboardPreviewSectionComponent renderiza app-card con hub.title y hub.value.

#hubWrapper obtiene .animate-in cuando IntersectionObserver simulated entry.

appFloating3d elemento tiene attribute floatIndex="7".

E2E:

Visually confirm hub sits centered and floats.

Compare previous hub glow (manual QA) — glow now smaller.

Notas de rendimiento y accesibilidad

Floating3dDirective must run outside Angular change detection (NgZone.runOutsideAngular).

Avoid heavy DOM reads in RAF.

Keep transform-only animations to avoid layout thrashing.

Hub remains decorative: mark decorative icons with aria-hidden="true". Title/value are content and remain accessible.

Checklist final antes de merge

 Antiguo Hub visual y assets removidos.

 HUB_DATA añadido y usado.

 CardComponent shows expected styles and projected rows.

 Floating3dDirective applied with floatIndex=7.

 .hub-entrance.animate-in added on intersection (and observer disconnected).

 RAF / observer cleaned up on destroy.

 Unit/E2E tests updated.

 Visual QA passed (centered, z-index, glow, hover border intensificado).

 No console warnings / no layout thrash on animation.