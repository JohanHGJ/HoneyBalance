import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, EMPTY, switchMap, tap, catchError, map } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminUsersService } from '../../services/admin-users.service';
import { AuthService } from '../../../../core/services/auth.service';
import { environment } from '../../../../../environments/environment';

type UsuariosTab = 'usuarios' | 'roles';
type RoleId = 'SuperAdmin' | 'Administrador' | 'Usuario';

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
  SuperAdmin:    { label: 'SuperAdmin',    color: '#8B5CF6', bg: 'rgba(139,92,246,0.14)' },
  Administrador: { label: 'Administrador', color: '#FFD8A9', bg: 'rgba(255,216,169,0.14)' },
  Usuario:       { label: 'Usuario',       color: '#10B981', bg: 'rgba(16,185,129,0.14)' },
};

const ROLE_COLORS: Record<string, string> = {
  SuperAdmin: '#8B5CF6',
  Administrador: '#FFD8A9',
  Usuario: '#10B981',
};

interface RoleDefinition {
  id: RoleId;
  name: string;
  description: string;
  iconPath: string;
  userCount: number;
  color: string;
  colorDim: string;
  permissions: string[];
}

interface Permission {
  key: string;
  label: string;
  description: string;
}

const ALL_PERMISSIONS: Permission[] = [
  { key: 'manage_personal',    label: 'Vista Personal',     description: 'Acceso completo a ingresos, metas y entornos personales' },
  { key: 'manage_empresarial', label: 'Vista Empresarial',  description: 'Acceso completo a flujo de caja, reportes y configuración empresarial' },
  { key: 'view_admin',         label: 'Panel Admin',        description: 'Acceso a vista de administración del sistema' },
  { key: 'view_users',         label: 'Gestionar Usuarios', description: 'Ver y administrar usuarios registrados' },
  { key: 'view_analiticas',    label: 'Analíticas',         description: 'Ver métricas y logs del sistema' },
  { key: 'manage_roles',       label: 'Gestionar Roles',    description: 'Asignar y modificar roles de acceso' },
];

const ROLES: RoleDefinition[] = [
  {
    id: 'SuperAdmin',
    name: 'SuperAdmin',
    description: 'Acceso exclusivo al panel de administración. Único rol que puede gestionar roles y permisos.',
    iconPath: 'M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z',
    userCount: 1,
    color: '#8B5CF6',
    colorDim: 'rgba(139,92,246,0.12)',
    permissions: ['view_admin', 'view_users', 'view_analiticas', 'manage_roles'],
  },
  {
    id: 'Administrador',
    name: 'Administrador',
    description: 'Acceso completo al software y al panel admin, excepto la gestión de roles.',
    iconPath: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    userCount: 0,
    color: '#FFD8A9',
    colorDim: 'rgba(255,216,169,0.12)',
    permissions: ['manage_personal', 'manage_empresarial', 'view_admin', 'view_users', 'view_analiticas'],
  },
  {
    id: 'Usuario',
    name: 'Usuario',
    description: 'Acceso completo a las vistas personal y empresarial. Sin acceso al panel admin.',
    iconPath: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8',
    userCount: 0,
    color: '#10B981',
    colorDim: 'rgba(16,185,129,0.12)',
    permissions: ['manage_personal', 'manage_empresarial'],
  },
];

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
  changeDetection: ChangeDetectionStrategy.Default,
  templateUrl: './admin-usuarios.component.html',
  styleUrl: './admin-usuarios.component.scss',
})
export class AdminUsuariosComponent implements OnInit {
  private adminUsersService = inject(AdminUsersService);
  private http = inject(HttpClient);
  private destroyRef = inject(DestroyRef);
  authService = inject(AuthService);

  activeTab = signal<UsuariosTab>('usuarios');

  searchQuery = signal('');
  statusFilter = signal<'todos' | 'activo' | 'inactivo'>('todos');
  currentPage = signal(1);
  totalPages = signal(1);
  loading = signal(false);
  error = signal('');
  users = signal<DisplayUser[]>([]);
  totalUsers = signal(0);
  pageSize = 10;
  roleConfig = ROLE_CONFIG;
  startIndex  = computed(() => (this.currentPage() - 1) * this.pageSize);
  endIndex    = computed(() => this.startIndex() + this.pageSize);
  pageNumbers = computed(() => this.getPageNumbers(this.currentPage(), this.totalPages()));

  // ponytail: switchMap cancela la request anterior cuando llega nueva búsqueda/filtro/página
  private loadSubject$ = new Subject<{ page: number; search: string; status: string }>();

  constructor() {
    this.loadSubject$.pipe(
      tap(() => { this.loading.set(true); this.error.set(''); }),
      switchMap(({ page, search, status }) =>
        this.adminUsersService.getUsuarios(page, this.pageSize, search, status).pipe(
          map(data => ({ data, page })),
          catchError(() => {
            this.error.set('Error al cargar usuarios. Verifica tu conexión e intenta de nuevo.');
            this.loading.set(false);
            return EMPTY;
          })
        )
      ),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ data, page }) => {
      this.currentPage.set(page);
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
    });
  }

  ngOnInit(): void {
    this.loadUsuarios(1, '', '');
    this.loadRolesData();
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.loadUsuarios(1, value, this.statusFilter() === 'todos' ? '' : this.statusFilter());
  }

  onStatusChange(value: string): void {
    this.statusFilter.set(value as 'todos' | 'activo' | 'inactivo');
    this.loadUsuarios(1, this.searchQuery(), value === 'todos' ? '' : value);
  }

  private loadUsuarios(page: number, search: string, status: string): void {
    this.loadSubject$.next({ page, search, status });
  }

  reintentar(): void {
    this.loadUsuarios(
      this.currentPage(),
      this.searchQuery(),
      this.statusFilter() === 'todos' ? '' : this.statusFilter(),
    );
  }

  isActive(userId: number): boolean {
    return this.users().find((u) => u.id === userId)?.status === 'activo';
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.loadUsuarios(
        page,
        this.searchQuery(),
        this.statusFilter() === 'todos' ? '' : this.statusFilter(),
      );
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
    if (currentPage <= 3)              return [1, 2, 3, 4, '...', totalPages];
    if (currentPage >= totalPages - 2) return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  }

  // ── Roles tab ────────────────────────────────────────────────────────────────
  roles = signal<RoleDefinition[]>(ROLES);
  permissions = ALL_PERMISSIONS;

  private loadRolesData(): void {
    this.adminUsersService.getUsuarios(1, 50)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.roles.set(
            ROLES.map((r) => ({
              ...r,
              userCount: data.items.filter((u) => u.rol === r.id).length,
            })),
          );
        },
      });
  }

  hasPermission(roleId: RoleId, permKey: string): boolean {
    const role = this.roles().find((r) => r.id === roleId);
    return role?.permissions.includes(permKey) ?? false;
  }

  getRoleConfig(roleId: RoleId): RoleDefinition {
    return this.roles().find((r) => r.id === roleId) ?? this.roles()[2];
  }

  // ── Modal ────────────────────────────────────────────────────────────────────
  allRoleIds: RoleId[] = ['Administrador', 'Usuario'];
  modalUser = signal<DisplayUser | null>(null);
  modalNewRole = signal<RoleId | null>(null);
  modalPassword = signal('');
  modalSaving = signal(false);
  modalError = signal('');

  openRoleModal(user: DisplayUser): void {
    this.modalUser.set(user);
    this.modalNewRole.set(user.role as RoleId);
    this.modalPassword.set('');
    this.modalError.set('');
  }

  closeRoleModal(): void {
    this.modalUser.set(null);
  }

  confirmRoleChange(): void {
    const user = this.modalUser();
    const newRole = this.modalNewRole();
    const password = this.modalPassword().trim();
    if (!user || !newRole || !password || newRole === user.role) return;

    const email = this.authService.getCurrentUser()?.email;
    if (!email) { this.modalError.set('No se pudo obtener la sesión actual.'); return; }

    this.modalSaving.set(true);
    this.modalError.set('');

    this.http.post<{ token: string }>(`${environment.apiBase}/auth/login`, { email, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.doRoleChange(user, newRole),
        error: (err) => {
          const status = err?.status;
          if (status === 401 || status === 400) {
            this.modalError.set('Contraseña incorrecta. Por favor verifica e intenta de nuevo.');
          } else {
            this.modalError.set('Error al verificar la contraseña. Intenta de nuevo.');
          }
          this.modalSaving.set(false);
        },
      });
  }

  private doRoleChange(user: DisplayUser, newRole: RoleId): void {
    this.adminUsersService.cambiarRol(user.id, newRole)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.users.update((list) =>
            list.map((u) =>
              u.id === user.id
                ? { ...u, role: newRole, color: ROLE_COLORS[newRole] ?? '#A1A1B5' }
                : u,
            ),
          );
          this.modalSaving.set(false);
          this.closeRoleModal();
          this.loadRolesData();
        },
        error: () => {
          this.modalError.set('Error al cambiar el rol. Verifica tu conexión e intenta de nuevo.');
          this.modalSaving.set(false);
        },
      });
  }
}
