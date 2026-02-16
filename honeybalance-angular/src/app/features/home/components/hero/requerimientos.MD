Actúa como Senior Angular Developer. Transforma la especificación original (React/motion) a un prompt técnico listo para que un agente/programador implemente la funcionalidad en Angular 17+ (standalone components) con Tailwind CSS y @angular/animations. No cambies la UX ni valores de diseño; adapta la implementación a patrones Angular, rendimiento y accesibilidad.

Resumen rápido de la tarea

Crear un botón "Ver cómo funciona" que abre un modal tour llamado InteractiveDemoComponent.

InteractiveDemoComponent es un modal controlado por @Input() isOpen: boolean y @Output() close = new EventEmitter<void>().

Tour con 5 pasos (STEPS). Al abrir, currentStep se resetea a 0. Hay bloqueo isAnimating entre pasos (500ms).

Todas las animaciones deben implementarse con @angular/animations cuando aplique; los temporizadores y locks se implementan manteniendo buenas prácticas (NgZone, limpieza).

Usar standalone components, ChangeDetectionStrategy.OnPush en subcomponentes, Tailwind para estilos, buenas prácticas A11y y limpieza de recursos.

Componentes a crear (nombres y contrato)

DemoButtonComponent (opcional)

Exportable o inline: <button (click)="openDemo()">Ver cómo funciona</button>.

Estilos exactos según la spec (Tailwind classes o estilos inline).

Si lo implementas como componente: @Output() open = new EventEmitter<void>().

InteractiveDemoComponent (principal)

@Component({ standalone: true, selector: 'app-interactive-demo', changeDetection: ChangeDetectionStrategy.OnPush, imports: [CommonModule, ...], animations: [ overlayAnim, modalAnim, stepAnim, toastAnim ] })
export class InteractiveDemoComponent {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
}


Debe resetear currentStep cada vez que isOpen cambia a true.

Debe exponer @Input()/@Output() exactamente como arriba.

(Opcional) TourDotComponent — indicador visual de pasos (pequeño, stateless).

Nota: si el proyecto ya tiene un componente de botón genérico o modal, reutilizarlo; si no, crear los componentes standalone.

Tipos / constantes (TypeScript)

Define tipos y STEPS en TypeScript:

export interface Step {
  id: 'intro'|'transaction'|'analysis'|'goal'|'success';
  title: string;
  text: string;
  action: string;
  // opcionales por paso:
  inputLabel?: string;
  inputValue?: string;
  amountLabel?: string;
  amountValue?: string;
  insight?: string;
  goalName?: string;
  goalTarget?: string;
}

export const STEPS: Step[] = [ /* copiar los 5 pasos con todos los campos */ ];

Estado interno y lógica requerida (detallado)

Dentro de InteractiveDemoComponent:

currentStep = 0;         // 0..4
isAnimating = false;     // evita avanzar mientras se anima
private nextTimeout?: number | ReturnType<typeof setTimeout>;

// reset al abrir:
ngOnChanges(changes: SimpleChanges) {
  if (changes['isOpen'] && changes['isOpen'].currentValue === true) {
    this.currentStep = 0;
    // opcional: cancelar timeouts previos, preparar focus
  }
}

handleNext() {
  if (this.isAnimating) return;
  this.isAnimating = true;
  //usar runOutsideAngular para el timeout y luego markForCheck()
  this.ngZone.runOutsideAngular(() => {
    this.nextTimeout = window.setTimeout(() => {
      this.ngZone.run(() => {
        if (this.currentStep < STEPS.length - 1) {
          this.currentStep++;
        } else {
          this.close.emit();
        }
        this.isAnimating = false;
        this.cd.markForCheck(); // si OnPush
      });
    }, 500);
  });
}

ngOnDestroy() {
  if (this.nextTimeout) clearTimeout(this.nextTimeout);
}


Notas técnicas:

Usa NgZone.runOutsideAngular() para evitar detecciones de cambio innecesarias durante el setTimeout.

Marca la vista con ChangeDetectorRef.markForCheck() después de actualizar estado si usas OnPush.

Cancela timeouts en ngOnDestroy.

Render / HTML (estructura esperada)

Si isOpen === false el componente puede no renderizar el modal; preferible usar @if (isOpen) (Angular 17 @if) para que Angular lo añada/quite del DOM y las animaciones :enter/:leave funcionen.

Estructura DOM del modal:

Overlay (fullscreen) — animación overlayAnim.

Backdrop (clickable) — clic llama onClose().

Modal container — animación modalAnim. Contiene:

Header: dot animado (pulse), texto DEMO_MODE_ACTIVE (monospace), close button (X) con aria-label.

Content Area: @if que renderiza stepContent con @trigger('stepAnim') y [@stepAnim]="currentStep" o usar keyed view by key=STEP.id para forzar re-render animado.

Footer: action button + progress dots.

Siempre incluir atributos ARIA: role="dialog", aria-modal="true", aria-labelledby, focus management (focus first actionable element).

Animations — definición en @Component

Agrega animations con triggers nombrados y parámetros exactamente según la spec. Ejemplo resumido:

export const overlayAnim = trigger('overlayAnim', [
  transition(':enter', [ style({ opacity: 0 }), animate('300ms ease-out', style({ opacity: 1 })) ]),
  transition(':leave', [ animate('200ms ease-in', style({ opacity: 0 })) ])
]);

export const modalAnim = trigger('modalAnim', [
  transition(':enter', [
    style({ transform: 'scale(0.9) translateY(20px)', opacity: 0 }),
    animate('300ms cubic-bezier(.2,.8,.2,1)', style({ transform: 'scale(1) translateY(0)', opacity: 1 }))
  ]),
  transition(':leave', [
    animate('250ms ease-in', style({ transform: 'scale(0.9) translateY(20px)', opacity: 0 }))
  ])
]);

export const stepAnim = trigger('stepAnim', [
  transition('* => *', [
    query(':enter, :leave', style({ position: 'absolute', width: '100%' }), { optional: true }),
    group([
      query(':leave', [
        animate('300ms ease-in', style({ opacity: 0, transform: 'translateX(-20px)' }))
      ], { optional: true }),
      query(':enter', [
        style({ opacity: 0, transform: 'translateX(20px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateX(0)' }))
      ], { optional: true })
    ])
  ])
]);

export const toastAnim = trigger('toastAnim', [ /* similar to spec */ ]);


Observaciones:

stepAnim usa query() y group() para modo wait (esperar la salida antes de la entrada). Si hay complejidad, manejar isAnimating como lock y coordinar con animation callbacks (@animation.done).

Visuals por paso (adaptar exactamente a Angular templates)

Implementa cada paso usando componentes HTML con clases Tailwind tal como la spec (backgrounds, bordes, tamaños). Ejemplos:

Paso transaction: card con label, icono Coffee (lucide-angular), texto Cappuccino Grande, monto in red (monospace).

Paso analysis: insight card con background blue-500/10, texto insight y barra con width animada a 65% — en Angular puedes disparar la animación de la barra al entrar en el paso con @if (currentStep === 2) y aplicar @animateBar trigger o usar CSS transition con class toggled por una propiedad booleana puesta true cuando step entra (usar AnimationEvent para más precisión).

Paso goal: card centrada con icon PiggyBank.

Paso success: círculo amarillo con icon Check y animación scale spring-like: puedes aproximarlo con animate('400ms cubic-bezier(.34,1.56,.64,1)') o usar keyframes.

Footer — botón de acción principal

Botón full-width, aria-disabled cuando isAnimating === true.

Label dinámico STEPS[currentStep].action.

handleNext() debe ser el handler (bloquea con isAnimating).

Aplicar :active scale CSS y sombra según spec.

Progress indicators (dots)

Renderizar 5 indicadores.

Dot activo: width 32px, height 4px, bg #f6c667.

Dot inactivo: width 8px, height 4px, bg #333.

Animar ancho y color con Angular animations o simplemente con CSS transitions y clases CSS que se actualizan por binding al currentStep.

Accessibility (obligatorio)

role="dialog" y aria-modal="true".

aria-labelledby apuntando al title h3 del paso actual.

Close button con aria-label="Cerrar demo".

Trap focus dentro del modal (usar cdkTrapFocus si CDK disponible; si no, implementar foco manual: on open, focus primer focusable and handle Tab/Shift+Tab).

Cerrar con Esc key — agregar host keydown listener que llama onClose() si Esc.

Toast role status y aria-live="polite".

Performance y limpieza

ChangeDetectionStrategy.OnPush en componentes que lo permitan; usar markForCheck() cuando se actualice estado desde fuera de Angular zone.

Cancelar timeouts en ngOnDestroy.

No usar setInterval; sólo setTimeout breve (500ms).

Si la animación de paso depende del final de la animación en pantalla, preferir usar eventos (@stepAnim.done) para avanzar en lugar de setTimeout — sugerencia: preferir AnimationEvent cuando sea posible para mayor robustez.

Testing & QA (mínimo)

Unit tests:

isOpen true muestra modal; false lo oculta.

handleNext() avanza pasos y respeta isAnimating.

Al cierre, close.emit() se dispara en el último paso.

Esc cierra modal.

onClose() cancela timeouts.

E2E:

Abrir modal desde botón; recorrer tour; verificar entradas y cierre.

Visual:

Verificar tamaños de fuente, paddings y colores contra la especificación exacta.

Sugerencia de entrega (tareas para el agente)

Crear InteractiveDemoComponent (standalone) + exportar.

Añadir STEPS en interactive-demo.constants.ts o dentro del componente.

Implementar animaciones overlayAnim, modalAnim, stepAnim, toastAnim dentro de animations del componente.

Implementar HTML con Tailwind clases para header, content by step, footer, dots.

Implementar handleNext() con NgZone y cleanup.

Implementar focus trap básico + Esc to close.

Añadir demo trigger button con las clases exactas de estilo del spec.

Escribir tests unitarios (mínimo) y verificar manualmente la UX.

Documentar en un pequeño README del componente: API (@Input / @Output), dependencias (lucide), y notas sobre OnPush/ngZone.

Checklist final (para confirmar al terminar)

 @Input() isOpen y @Output() close correctamente implementados.

 Reset de currentStep al abrir.

 isAnimating bloquea correctamente y se limpia.

 Todas las animaciones coinciden en timing y easing con la spec.

 Botón acción deshabilitado durante isAnimating.

 Toast y close button funcionan correctamente.

 Focus trap y Esc cerrando implementados.

 Timeouts cancelados en ngOnDestroy.

 Tests unitarios básicos cubiertos.

 CSS/Tailwind sigue los estilos exactos del spec (paddings, colores, bordes).