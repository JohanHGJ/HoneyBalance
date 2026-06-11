import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminUsersService } from '../../services/admin-users.service';
import { AuthService } from '../../../../core/services/auth.service';

interface DisplayUser {
  id: number;
  initials: string;
  name: string;
  email: string;
  registeredDate: string;
  role: string;
  status: 'activo' | 'inactivo';
  color: string;
}

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  SuperAdmin:    { label: 'SuperAdmin',   color: '#8B5CF6', bg: 'rgba(139,92,246,0.14)' },
  Administrador: { label: 'Administrador',color: '#FFD8A9', bg: 'rgba(255,216,169,0.14)' },
  Usuario:       { label: 'Usuario',      color: '#10B981', bg: 'rgba(16,185,129,0.14)' },
};

const ROLE_COLORS: Record<string, string> = {
  SuperAdmin: '#8B5CF6',
  Administrador: '#FFD8A9',
  Usuario: '#10B981',
};

function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-usuarios.component.html',
  styleUrl: './admin-usuarios.component.scss',
})
export class AdminUsuariosComponent {
  private adminUsersService = inject(AdminUsersService);
  authService = inject(AuthService);

  searchQuery = signal('');
  statusFilter = signal<'todos' | 'activo' | 'inactivo'>('todos');
  currentPage = signal(1);
  totalPages = signal(1);

  loading = signal(false);
  savingRoleUserId = signal<number | null>(null);
  users = signal<DisplayUser[]>([]);
  totalUsers = signal(0);
  pageSize = 8;

  roleConfig = ROLE_CONFIG;
  assignableRoles = ['Administrador', 'Usuario'];

  filteredUsers = computed(() => this.users());

  constructor() {
    effect(() => {
      const search = this.searchQuery();
      const status = this.statusFilter();
      const page = this.currentPage();
      this.loadUsuarios(page, search, status === 'todos' ? '' : status);
    });
  }

  private loadUsuarios(page: number, search: string, status: string): void {
    this.loading.set(true);
    this.adminUsersService.getUsuarios(page, this.pageSize, search, status).subscribe({
      next: (data) => {
        this.users.set(
          data.items.map((u) => ({
            id: u.id,
            initials: getInitials(u.nombreCompleto),
            name: u.nombreCompleto,
            email: u.email,
            registeredDate: formatDate(u.fechaRegistro),
            role: u.rol,
            status: u.activo ? 'activo' : 'inactivo',
            color: ROLE_COLORS[u.rol] ?? '#A1A1B5',
          })),
        );
        this.totalUsers.set(data.total);
        this.totalPages.set(Math.max(1, Math.ceil(data.total / this.pageSize)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  isActive(userId: number): boolean {
    return this.users().find((u) => u.id === userId)?.status === 'activo';
  }

  changeRole(userId: number, newRole: string): void {
    if (!this.authService.isSuperAdmin()) return;
    const user = this.users().find((u) => u.id === userId);
    if (!user || user.role === newRole || user.role === 'SuperAdmin') return;

    this.savingRoleUserId.set(userId);
    this.adminUsersService.cambiarRol(userId, newRole).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((u) =>
            u.id === userId
              ? { ...u, role: updated.rol, color: ROLE_COLORS[updated.rol] ?? '#A1A1B5' }
              : u,
          ),
        );
        this.savingRoleUserId.set(null);
      },
      error: () => this.savingRoleUserId.set(null),
    });
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  pageRange(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }
}
