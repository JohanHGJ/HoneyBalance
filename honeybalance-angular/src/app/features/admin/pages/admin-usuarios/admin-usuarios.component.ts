import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  effect,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminUsersService } from '../../services/admin-users.service';
import { AuthService } from '../../../../core/services/auth.service';
import { environment } from '../../../../../environments/environment';

type UsuariosTab = 'usuarios' | 'roles';
type RoleId = 'SuperAdmin' | 'Administrador' | 'Usuario';

// ── Interfaces Usuarios ──────────────────────────────────────────────────────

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

// ── Interfaces Roles ─────────────────────────────────────────────────────────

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

interface RoleUser {
  id: number;
  initials: string;
  name: string;
  email: string;
  role: RoleId;
  color: string;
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-usuarios.component.html',
  styleUrl: './admin-usuarios.component.scss',
})
export class AdminUsuariosComponent implements OnInit {
  private adminUsersService = inject(AdminUsersService);
  private http = inject(HttpClient);
  authService = inject(AuthService);

  // ── Tab ──────────────────────────────────────────────────────────────────────
  activeTab = signal<UsuariosTab>('usuarios');

  // ── Usuarios tab ─────────────────────────────────────────────────────────────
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

  ngOnInit(): void {
    this.loadRolesData();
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
    if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page);
  }

  pageRange(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }

  // ── Roles tab ────────────────────────────────────────────────────────────────
  roles = signal<RoleDefinition[]>(ROLES);
  permissions = ALL_PERMISSIONS;
  roleUsers = signal<RoleUser[]>([]);
  allRoleIds: RoleId[] = ['Administrador', 'Usuario'];
  userRoles = signal<Map<number, RoleId>>(new Map());
  rolesLoading = signal(false);
  savingUserId = signal<number | null>(null);

  assignPage = signal(1);
  assignPageSize = 8;

  assignTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.roleUsers().length / this.assignPageSize)),
  );

  pagedRoleUsers = computed(() => {
    const start = (this.assignPage() - 1) * this.assignPageSize;
    return this.roleUsers().slice(start, start + this.assignPageSize);
  });

  setAssignPage(p: number): void {
    if (p >= 1 && p <= this.assignTotalPages()) this.assignPage.set(p);
  }

  assignPageRange = computed(() =>
    Array.from({ length: this.assignTotalPages() }, (_, i) => i + 1),
  );

  modalUser = signal<RoleUser | null>(null);
  modalNewRole = signal<RoleId | null>(null);
  modalPassword = signal('');
  modalSaving = signal(false);
  modalError = signal('');

  openRoleModal(user: RoleUser): void {
    this.modalUser.set(user);
    this.modalNewRole.set(this.getUserRole(user.id));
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
    if (!user || !newRole || !password) return;

    const email = this.authService.getCurrentUser()?.email;
    if (!email) { this.modalError.set('No se pudo obtener la sesión actual.'); return; }

    this.modalSaving.set(true);
    this.modalError.set('');

    this.http.post<{ token: string }>(`${environment.apiBase}/auth/login`, { email, password }).subscribe({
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

  private doRoleChange(user: RoleUser, newRole: RoleId): void {
    this.savingUserId.set(user.id);
    this.adminUsersService.cambiarRol(user.id, newRole).subscribe({
      next: () => {
        this.userRoles.update((map) => {
          const next = new Map(map);
          next.set(user.id, newRole);
          return next;
        });
        this.roleUsers.update((list) =>
          list.map((u) =>
            u.id === user.id
              ? { ...u, role: newRole, color: ROLES.find((r) => r.id === newRole)?.color ?? u.color }
              : u,
          ),
        );
        this.savingUserId.set(null);
        this.modalSaving.set(false);
        this.closeRoleModal();
      },
      error: () => {
        this.modalError.set('Error al cambiar el rol. Verifica tu conexión e intenta de nuevo.');
        this.savingUserId.set(null);
        this.modalSaving.set(false);
      },
    });
  }

  private loadRolesData(): void {
    this.rolesLoading.set(true);
    this.adminUsersService.getUsuarios(1, 50).subscribe({
      next: (data) => {
        const users: RoleUser[] = data.items.map((u) => ({
          id: u.id,
          initials: getInitials(u.nombreCompleto),
          name: u.nombreCompleto,
          email: u.email,
          role: (u.rol as RoleId) ?? 'Usuario',
          color: ROLES.find((r) => r.id === u.rol)?.color ?? '#A1A1B5',
        }));

        this.roleUsers.set(users);
        this.userRoles.set(new Map(users.map((u) => [u.id, u.role])));

        const updatedRoles = ROLES.map((r) => ({
          ...r,
          userCount: data.items.filter((u) => u.rol === r.id).length,
        }));
        this.roles.set(updatedRoles);
        this.rolesLoading.set(false);
      },
      error: () => this.rolesLoading.set(false),
    });
  }

  hasPermission(roleId: RoleId, permKey: string): boolean {
    const role = this.roles().find((r) => r.id === roleId);
    return role?.permissions.includes(permKey) ?? false;
  }

  getRoleConfig(roleId: RoleId): RoleDefinition {
    return this.roles().find((r) => r.id === roleId) ?? this.roles()[2];
  }

  getUserRole(userId: number): RoleId {
    return this.userRoles().get(userId) ?? 'Usuario';
  }
}
