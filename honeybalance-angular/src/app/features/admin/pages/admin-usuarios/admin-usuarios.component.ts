import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type UserRole = 'superadmin' | 'admin' | 'soporte' | 'lectura';
type UserStatus = 'activo' | 'inactivo';

interface MockUser {
  id: number;
  initials: string;
  name: string;
  email: string;
  registeredDate: string;
  role: UserRole;
  status: UserStatus;
  color: string;
}

const MOCK_USERS: MockUser[] = [
  { id: 1,  initials: 'MA', name: 'María Almanza',    email: 'maria.almanza@honeybalance.com', registeredDate: '15 Ene 2024', role: 'superadmin', status: 'activo',   color: '#8B5CF6' },
  { id: 2,  initials: 'JR', name: 'Juan Rodríguez',   email: 'juan.r@gmail.com',               registeredDate: '03 Feb 2024', role: 'admin',      status: 'activo',   color: '#FFD8A9' },
  { id: 3,  initials: 'CG', name: 'Carlos García',    email: 'cgarcia@empresa.mx',             registeredDate: '18 Feb 2024', role: 'soporte',    status: 'activo',   color: '#10B981' },
  { id: 4,  initials: 'LP', name: 'Laura Pérez',      email: 'lperez@correo.com',              registeredDate: '01 Mar 2024', role: 'lectura',    status: 'inactivo', color: '#F43F5E' },
  { id: 5,  initials: 'AS', name: 'Andrés Suárez',    email: 'andres.s@honeybalance.com',      registeredDate: '22 Mar 2024', role: 'soporte',    status: 'activo',   color: '#F59E0B' },
  { id: 6,  initials: 'VH', name: 'Valentina Herrera',email: 'vherrera@outlook.com',           registeredDate: '08 Abr 2024', role: 'lectura',    status: 'activo',   color: '#06B6D4' },
  { id: 7,  initials: 'DM', name: 'Diego Morales',    email: 'dmorales@finanzas.co',           registeredDate: '14 Abr 2024', role: 'admin',      status: 'activo',   color: '#8B5CF6' },
  { id: 8,  initials: 'AC', name: 'Ana Castillo',     email: 'ana.c@gmail.com',                registeredDate: '29 Abr 2024', role: 'soporte',    status: 'inactivo', color: '#10B981' },
  { id: 9,  initials: 'RF', name: 'Roberto Fuentes',  email: 'rfuentes@negocios.mx',           registeredDate: '05 May 2024', role: 'lectura',    status: 'activo',   color: '#F97316' },
  { id: 10, initials: 'SV', name: 'Sofía Vargas',     email: 'sofia.v@correo.com',             registeredDate: '12 May 2024', role: 'soporte',    status: 'activo',   color: '#EC4899' },
];

const ROLE_CONFIG: Record<UserRole, { label: string; color: string; bg: string }> = {
  superadmin: { label: 'Superadmin', color: '#8B5CF6', bg: 'rgba(139,92,246,0.14)' },
  admin:      { label: 'Admin',      color: '#FFD8A9', bg: 'rgba(255,216,169,0.14)' },
  soporte:    { label: 'Soporte',    color: '#F59E0B', bg: 'rgba(245,158,11,0.14)' },
  lectura:    { label: 'Solo Lectura', color: '#A1A1B5', bg: 'rgba(161,161,181,0.14)' },
};

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-usuarios.component.html',
  styleUrl: './admin-usuarios.component.scss',
})
export class AdminUsuariosComponent {
  searchQuery = signal('');
  statusFilter = signal<'todos' | 'activo' | 'inactivo'>('todos');
  currentPage = signal(1);
  totalPages = 5;

  activeStatuses = signal<Set<number>>(new Set([1, 2, 3, 5, 6, 7, 9, 10]));

  roleConfig = ROLE_CONFIG;

  filteredUsers = computed(() => {
    const q = this.searchQuery().toLowerCase();
    const s = this.statusFilter();
    return MOCK_USERS.filter((u) => {
      const matchStatus = s === 'todos' || u.status === s;
      const matchQuery =
        !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  });

  isActive(userId: number): boolean {
    return this.activeStatuses().has(userId);
  }

  toggleStatus(userId: number): void {
    this.activeStatuses.update((set) => {
      const next = new Set(set);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  setPage(page: number): void {
    this.currentPage.set(page);
  }

  pageRange(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }
}
