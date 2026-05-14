import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type RoleId = 'superadmin' | 'admin' | 'soporte' | 'lectura';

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
  { key: 'view_users',    label: 'Ver Usuarios',          description: 'Listar y buscar usuarios del sistema' },
  { key: 'edit_users',    label: 'Editar Usuarios',        description: 'Modificar datos y estado de usuarios' },
  { key: 'delete_users',  label: 'Eliminar Usuarios',      description: 'Dar de baja permanentemente cuentas' },
  { key: 'view_reports',  label: 'Ver Reportes',           description: 'Acceder a reportes y analíticas' },
  { key: 'manage_roles',  label: 'Gestionar Roles',        description: 'Asignar y modificar roles de acceso' },
  { key: 'view_logs',     label: 'Ver Logs de Auditoría',  description: 'Consultar registros de actividad' },
  { key: 'system_cfg',    label: 'Config. del Sistema',    description: 'Modificar parámetros globales de la app' },
];

const ROLES: RoleDefinition[] = [
  {
    id: 'superadmin',
    name: 'Superadmin',
    description: 'Acceso total e irrestricto al sistema',
    iconPath: 'M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z',
    userCount: 1,
    color: '#8B5CF6',
    colorDim: 'rgba(139,92,246,0.12)',
    permissions: ['view_users','edit_users','delete_users','view_reports','manage_roles','view_logs','system_cfg'],
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Administración general sin configuración de sistema',
    iconPath: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    userCount: 4,
    color: '#FFD8A9',
    colorDim: 'rgba(255,216,169,0.12)',
    permissions: ['view_users','edit_users','view_reports','manage_roles','view_logs'],
  },
  {
    id: 'soporte',
    name: 'Soporte',
    description: 'Atención y asistencia a usuarios de la plataforma',
    iconPath: 'M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z',
    userCount: 8,
    color: '#F59E0B',
    colorDim: 'rgba(245,158,11,0.12)',
    permissions: ['view_users','view_reports','view_logs'],
  },
  {
    id: 'lectura',
    name: 'Solo Lectura',
    description: 'Consulta sin capacidad de modificar datos',
    iconPath: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 100 6 3 3 0 000-6z',
    userCount: 15,
    color: '#A1A1B5',
    colorDim: 'rgba(161,161,181,0.12)',
    permissions: ['view_users','view_reports'],
  },
];

const ROLE_USERS: RoleUser[] = [
  { id: 1, initials: 'MA', name: 'María Almanza',    email: 'maria@honeybalance.com', role: 'superadmin', color: '#8B5CF6' },
  { id: 2, initials: 'JR', name: 'Juan Rodríguez',   email: 'juan.r@gmail.com',       role: 'admin',      color: '#FFD8A9' },
  { id: 3, initials: 'DM', name: 'Diego Morales',    email: 'dmorales@finanzas.co',   role: 'admin',      color: '#8B5CF6' },
  { id: 4, initials: 'CG', name: 'Carlos García',    email: 'cgarcia@empresa.mx',     role: 'soporte',    color: '#10B981' },
  { id: 5, initials: 'AS', name: 'Andrés Suárez',    email: 'andres.s@hb.com',        role: 'soporte',    color: '#F59E0B' },
  { id: 6, initials: 'SV', name: 'Sofía Vargas',     email: 'sofia.v@correo.com',     role: 'soporte',    color: '#EC4899' },
  { id: 7, initials: 'LP', name: 'Laura Pérez',      email: 'lperez@correo.com',      role: 'lectura',    color: '#F43F5E' },
  { id: 8, initials: 'VH', name: 'Valentina Herrera',email: 'vherrera@outlook.com',   role: 'lectura',    color: '#06B6D4' },
];

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-roles.component.html',
  styleUrl: './admin-roles.component.scss',
})
export class AdminRolesComponent {
  roles = ROLES;
  permissions = ALL_PERMISSIONS;
  roleUsers = ROLE_USERS;
  allRoleIds: RoleId[] = ['superadmin', 'admin', 'soporte', 'lectura'];

  userRoles = signal<Map<number, RoleId>>(
    new Map(ROLE_USERS.map((u) => [u.id, u.role])),
  );

  hasPermission(roleId: RoleId, permKey: string): boolean {
    const role = ROLES.find((r) => r.id === roleId);
    return role?.permissions.includes(permKey) ?? false;
  }

  setUserRole(userId: number, newRole: RoleId): void {
    this.userRoles.update((map) => {
      const next = new Map(map);
      next.set(userId, newRole);
      return next;
    });
  }

  getRoleConfig(roleId: RoleId): RoleDefinition {
    return ROLES.find((r) => r.id === roleId) ?? ROLES[3];
  }

  getUserRole(userId: number): RoleId {
    return this.userRoles().get(userId) ?? 'lectura';
  }
}
