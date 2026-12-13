import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, EMPTY, switchMap, tap, catchError, map } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AdminMensajesService,
  MensajeAdminDto,
} from '../../services/admin-mensajes.service';

type FiltroEstado = 'todos' | 'pendientes' | 'leidos' | 'respondidos';

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getReplySubject(asunto: string | null | undefined): string {
  if (!asunto) return 'Respuesta a tu mensaje';
  const lower = asunto.toLowerCase();
  if (lower.includes('recomendación') || lower.includes('recomendacion') || lower.includes('entorno')) {
    return `Respuesta a tu recomendación`;
  }
  if (lower.includes('reporte') || lower.includes('bug') || lower.includes('error') || lower.includes('problema')) {
    return `Respuesta a tu reporte`;
  }
  if (lower.includes('contacto') || lower.includes('consulta') || lower.includes('pregunta')) {
    return `Respuesta a tu consulta`;
  }
  return `Respuesta a: ${asunto}`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-admin-mensajes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-mensajes.component.html',
  styleUrl: './admin-mensajes.component.scss',
})
export class AdminMensajesComponent implements OnInit {
  private svc = inject(AdminMensajesService);
  private destroyRef = inject(DestroyRef);

  // Lista
  mensajes = signal<MensajeAdminDto[]>([]);
  total = signal(0);
  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 15;
  startIndex  = computed(() => (this.currentPage() - 1) * this.pageSize);
  endIndex    = computed(() => this.startIndex() + this.pageSize);
  pageNumbers = computed(() => this.getPageNumbers(this.currentPage(), this.totalPages()));

  filtroEstado = signal<FiltroEstado>('todos');
  loading = signal(false);
  error = signal('');

  // Detalle
  selectedMensaje = signal<MensajeAdminDto | null>(null);
  replyAsunto = signal('');
  replyCuerpo = signal('');
  sending = signal(false);
  sendSuccess = signal(false);
  sendError = signal('');
  markingRead = signal(false);
  markError = signal('');

  // Contador global sin leer
  totalSinLeer = signal(0);

  readonly estadoOpciones: { value: FiltroEstado; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'pendientes', label: 'Pendientes' },
    { value: 'leidos', label: 'Leídos' },
    { value: 'respondidos', label: 'Respondidos' },
  ];

  // ponytail: switchMap cancela la request anterior cuando llega una nueva (fix race condition)
  private loadTrigger$ = new Subject<{ page: number; leido?: boolean; respondido?: boolean }>();

  constructor() {
    this.loadTrigger$.pipe(
      tap(() => { this.loading.set(true); this.error.set(''); }),
      switchMap(({ page, leido, respondido }) =>
        this.svc.getMensajes(page, this.pageSize, leido, respondido).pipe(
          map(data => ({ data, page })),
          catchError(() => {
            this.error.set('Error al cargar mensajes. Verifica tu conexión e intenta de nuevo.');
            this.loading.set(false);
            return EMPTY;
          })
        )
      ),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ data, page }) => {
      this.currentPage.set(page);
      this.mensajes.set(data.items);
      this.total.set(data.total);
      this.totalPages.set(Math.max(1, Math.ceil(data.total / this.pageSize)));
      this.loading.set(false);
    });
  }

  ngOnInit(): void {
    this.loadMensajes();
    this.refreshSinLeer();
  }

  private refreshSinLeer(): void {
    this.svc.getMensajes(1, 1, false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (data) => this.totalSinLeer.set(data.total) });
  }

  private getFilterParams(): { leido?: boolean; respondido?: boolean } {
    switch (this.filtroEstado()) {
      case 'pendientes':  return { leido: false };
      case 'leidos':      return { leido: true };
      case 'respondidos': return { respondido: true };
      default:            return {};
    }
  }

  loadMensajes(page = 1): void {
    const { leido, respondido } = this.getFilterParams();
    this.loadTrigger$.next({ page, leido, respondido });
  }

  setFiltro(valor: FiltroEstado): void {
    this.filtroEstado.set(valor);
    this.loadMensajes(1);
  }

  selectMensaje(m: MensajeAdminDto): void {
    this.selectedMensaje.set(m);
    this.replyAsunto.set(getReplySubject(m.asunto));
    this.replyCuerpo.set('');
    this.sendSuccess.set(false);
    this.sendError.set('');
    this.markError.set('');
    this.markingRead.set(false);
    // En móvil el detalle ocupa el lugar de la lista: se muestra desde su inicio.
    if (typeof matchMedia === 'function' && matchMedia('(max-width: 768px)').matches) {
      window.scrollTo({ top: 0 });
    }
  }

  confirmarLeido(leido: boolean): void {
    const msg = this.selectedMensaje();
    if (!msg || this.markingRead()) return;
    this.markingRead.set(true);
    this.markError.set('');
    this.svc.marcarLeido(msg.id, leido)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.selectedMensaje.set(updated);
          this.markingRead.set(false);
          this.loadMensajes(this.currentPage());
          this.refreshSinLeer();
        },
        error: () => {
          this.markError.set('No se pudo actualizar el estado. Intenta de nuevo.');
          this.markingRead.set(false);
        },
      });
  }

  closeDetalle(): void {
    this.selectedMensaje.set(null);
  }

  sendReply(): void {
    const msg = this.selectedMensaje();
    if (!msg) return;
    const asunto = this.replyAsunto().trim();
    const cuerpo = this.replyCuerpo().trim();
    if (!asunto || !cuerpo) return;

    this.sending.set(true);
    this.sendError.set('');
    this.svc.responder(msg.id, { asunto, cuerpo })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.selectedMensaje.set(updated);
          this.sending.set(false);
          this.sendSuccess.set(true);
          this.replyCuerpo.set('');
          this.loadMensajes(this.currentPage());
          this.refreshSinLeer();
        },
        error: () => {
          this.sending.set(false);
          this.sendError.set('Error al enviar la respuesta. Inténtalo de nuevo.');
        },
      });
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.loadMensajes(page);
    }
  }

  goToPrev(): void { this.setPage(this.currentPage() - 1); }
  goToNext(): void { this.setPage(this.currentPage() + 1); }
  goToPage(page: number): void { this.setPage(page); }
  isEllipsis(page: number | string): boolean { return page === '...'; }
  min(a: number, b: number): number { return Math.min(a, b); }

  getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 3)                    return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2)       return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  }

  getInitials = getInitials;
  formatDate = (iso: string | null | undefined) => formatDate(iso);
}
