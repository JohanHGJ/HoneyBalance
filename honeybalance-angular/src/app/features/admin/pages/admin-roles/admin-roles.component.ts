import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminUsersService } from '../../services/admin-users.service';
import { AuthService } from '../../../../core/services/auth.service';
import { environment } from '../../../../../environments/environment';

type RoleId = 'SuperAdmin' | 'Administrador' | 'Usuario';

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
  { key: 'manage_personal',    label: 'Vista Personal',        description: 'Acceso completo a ingresos, metas y entornos personales' },
  { key: 'manage_empresarial', label: 'Vista Empresarial',     description: 'Acceso completo a flujo de caja, reportes y configuración empresarial' },
  { key: 'view_admin',         label: 'Panel Admin',           description: 'Acceso a vista de administración del sistema' },
  { key: 'view_users',         label: 'Gestionar Usuarios',    description: 'Ver y administrar usuarios registrados' },
  { key: 'view_analiticas',    label: 'Analíticas',            description: 'Ver métricas y logs del sistema' },
  { key: 'manage_roles',       label: 'Gestionar Roles',       description: 'Asignar y modificar roles de acceso' },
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

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-roles.component.html',
  styleUrl: './admin-roles.component.scss',
})
export class AdminRolesComponent implements OnInit {
  private adminUsersService = inject(AdminUsersService);
  private authService = inject(AuthService);
  private http = inject(HttpClient);

  roles = signal<RoleDefinition[]>(ROLES);
  permissions = ALL_PERMISSIONS;
  roleUsers = signal<RoleUser[]>([]);
  allRoleIds: RoleId[] = ['Administrador', 'Usuario'];

  userRoles = signal<Map<number, RoleId>>(new Map());

  loading = signal(false);
  savingUserId = signal<number | null>(null);

  // ── Paginación asignación ──────────────────────────────────────────────────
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

  // ── Modal cambio de rol ───────────────────────────────────────────────────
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
          list.map((u) => u.id === user.id ? { ...u, role: newRole, color: ROLES.find(r => r.id === newRole)?.color ?? u.color } : u)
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

  ngOnInit(): void {
    this.loading.set(true);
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
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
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
