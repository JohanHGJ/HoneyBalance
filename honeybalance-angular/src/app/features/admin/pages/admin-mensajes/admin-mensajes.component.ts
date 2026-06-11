import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  computed,
} from '@angular/core';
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
  selector: 'app-admin-mensajes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-mensajes.component.html',
  styleUrl: './admin-mensajes.component.scss',
})
export class AdminMensajesComponent {
  private svc = inject(AdminMensajesService);

  // ── lista ──────────────────────────────────────────────────────────────────
  mensajes = signal<MensajeAdminDto[]>([]);
  total = signal(0);
  currentPage = signal(1);
  totalPages = signal(1);
  pageSize = 15;

  filtroEstado = signal<FiltroEstado>('todos');
  loading = signal(false);

  // ── detalle ────────────────────────────────────────────────────────────────
  selectedMensaje = signal<MensajeAdminDto | null>(null);
  replyAsunto = signal('');
  replyCuerpo = signal('');
  sending = signal(false);
  sendSuccess = signal(false);
  sendError = signal('');

  readonly estadoOpciones: { value: FiltroEstado; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'pendientes', label: 'Pendientes' },
    { value: 'leidos', label: 'Leídos' },
    { value: 'respondidos', label: 'Respondidos' },
  ];

  totalSinLeer = computed(() => this.mensajes().filter((m) => !m.leido).length);

  constructor() {
    this.loadMensajes();
  }

  private leidoParam(): boolean | undefined {
    const f = this.filtroEstado();
    if (f === 'pendientes') return false;
    if (f === 'leidos' || f === 'respondidos') return true;
    return undefined;
  }

  loadMensajes(page = 1): void {
    this.loading.set(true);
    this.currentPage.set(page);
    this.svc.getMensajes(page, this.pageSize, this.leidoParam()).subscribe({
      next: (data) => {
        let items = data.items;
        if (this.filtroEstado() === 'respondidos') {
          items = items.filter((m) => !!m.respuesta);
        } else if (this.filtroEstado() === 'leidos') {
          items = items.filter((m) => m.leido && !m.respuesta);
        }
        this.mensajes.set(items);
        this.total.set(this.filtroEstado() === 'todos' ? data.total : items.length);
        this.totalPages.set(Math.max(1, Math.ceil(
          (this.filtroEstado() === 'todos' ? data.total : items.length) / this.pageSize
        )));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onFiltroChange(): void {
    this.loadMensajes(1);
  }

  markingRead = signal(false);

  selectMensaje(m: MensajeAdminDto): void {
    this.selectedMensaje.set(m);
    this.replyAsunto.set(getReplySubject(m.asunto));
    this.replyCuerpo.set('');
    this.sendSuccess.set(false);
    this.sendError.set('');
    this.markingRead.set(false);
  }

  confirmarLeido(leido: boolean): void {
    const msg = this.selectedMensaje();
    if (!msg) return;
    this.markingRead.set(true);
    this.svc.marcarLeido(msg.id, leido).subscribe({
      next: (updated) => {
        this.mensajes.update((list) =>
          list.map((item) => (item.id === msg.id ? updated : item)),
        );
        this.selectedMensaje.set(updated);
        this.markingRead.set(false);
      },
      error: () => this.markingRead.set(false),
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
    this.svc.responder(msg.id, { asunto, cuerpo }).subscribe({
      next: (updated) => {
        this.mensajes.update((list) =>
          list.map((item) => (item.id === msg.id ? updated : item)),
        );
        this.selectedMensaje.set(updated);
        this.sending.set(false);
        this.sendSuccess.set(true);
        this.replyCuerpo.set('');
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

  pageRange(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }

  getInitials = getInitials;
  formatDate = (iso: string | null | undefined) => formatDate(iso);
}
