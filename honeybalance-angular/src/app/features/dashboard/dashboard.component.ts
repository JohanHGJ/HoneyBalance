import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/services/api.service';
import {
  DashboardSidebarComponent,
  SidebarItem,
} from '../../shared/components/dashboard/dashboard-sidebar/dashboard-sidebar.component';
import {
  StatsCardComponent,
  StatsCardData,
} from '../../shared/components/dashboard/stats-card/stats-card.component';
import {
  TransactionItemComponent,
  Transaction,
} from '../../shared/components/dashboard/transaction-item/transaction-item.component';
import {
  GoalItemComponent,
  Goal,
} from '../../shared/components/dashboard/goal-item/goal-item.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    DashboardSidebarComponent,
    StatsCardComponent,
    TransactionItemComponent,
    GoalItemComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);

  user = signal<User | null>(null);
  sidebarCollapsed = signal<boolean>(false);

  // Sidebar items
  sidebarItems: SidebarItem[] = [
    { id: 'overview', label: 'Resumen', icon: 'layout-dashboard', route: '/dashboard' },
    { id: 'templates', label: 'Plantillas', icon: 'file-text', route: '/dashboard/templates' },
    {
      id: 'reports',
      label: 'Reportes',
      icon: 'bar-chart-2',
      route: '/dashboard/reports',
      badge: 3,
    },
    { id: 'goals', label: 'Metas', icon: 'target', route: '/dashboard/goals' },
    { id: 'settings', label: 'Configuración', icon: 'settings', route: '/dashboard/settings' },
  ];

  // Stats cards data (mock data - reemplazar con datos reales del backend)
  statsCards: StatsCardData[] = [
    {
      title: 'Balance Total',
      value: '$2,450,000',
      icon: 'wallet',
      trend: 12.5,
      color: '#FFD8A9',
    },
    {
      title: 'Ingresos del Mes',
      value: '$3,200,000',
      icon: 'trending-up',
      trend: 8.2,
      color: '#4ADE80',
    },
    {
      title: 'Gastos del Mes',
      value: '$1,750,000',
      icon: 'trending-down',
      trend: -3.1,
      color: '#EF4444',
    },
  ];

  // Transacciones recientes (mock data)
  recentTransactions: Transaction[] = [];

  // Metas de ahorro (mock data)
  savingsGoals: Goal[] = [
    {
      id: 1,
      nombre: 'Fondo de Emergencia',
      montoObjetivo: 5000000,
      montoActual: 3200000,
      color: '#4ADE80',
    },
    {
      id: 2,
      nombre: 'Vacaciones 2025',
      montoObjetivo: 3000000,
      montoActual: 1500000,
      color: '#3B82F6',
    },
    {
      id: 3,
      nombre: 'Nuevo Portátil',
      montoObjetivo: 2500000,
      montoActual: 800000,
      color: '#8B5CF6',
    },
  ];

  ngOnInit(): void {
    // Obtener el usuario actual
    this.authService.getUser().subscribe({
      next: (user: any) => {
        this.user.set(user);
        if (!user) {
          // Si no hay usuario, redirigir al home
          this.router.navigate(['/']);
        }
      },
      error: () => {
        // En caso de error, redirigir al home
        this.router.navigate(['/']);
      },
    });

    // Cargar datos del dashboard (aquí conectarás con el backend)
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    // TODO: Implementar llamadas al backend para obtener:
    // - Balance real
    // - Transacciones recientes
    // - Estadísticas del mes
    // - Metas de ahorro

    // Por ahora, usamos datos mock
    console.log('📊 Cargando datos del dashboard...');
  }

  onSidebarToggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
