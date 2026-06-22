import { Component, inject, ChangeDetectionStrategy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmpresaConfigService } from '../../services/empresa-config.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-empresa-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <header class="empresa-header">
      <!-- Left: branding -->
      <div class="empresa-header__left">
        <span class="empresa-header__title">{{ cfg.nombreEmpresa() }}</span>
        <span class="empresa-header__badge">Empresarial</span>
      </div>

      <!-- Right: actions -->
      <div class="empresa-header__right">
        <!-- Notificaciones -->
        <button class="empresa-header__icon-btn" title="Notificaciones">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" width="16" height="16">
            <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="empresa-header__notif-dot"></span>
        </button>

        <!-- Avatar -->
        <div class="empresa-header__avatar">
          <span>{{ cfg.inicialesEmpresa() }}</span>
        </div>
        <div class="empresa-header__user-info">
          <span class="empresa-header__user-name">{{ cfg.nombreEmpresa() }}</span>
          <span class="empresa-header__user-role">{{ userRole() }}</span>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .empresa-header {
      position: fixed;
      top: 0; left: 0; right: 0;
      height: 64px;
      z-index: 200;
      background: var(--hb-e-header-bg);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--hb-e-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      gap: 16px;
    }

    .empresa-header__left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .empresa-header__title {
      color: var(--hb-e-text);
      font-size: 15px;
      font-weight: 700;
      font-family: 'Inter', sans-serif;
    }

    .empresa-header__badge {
      background: rgba(var(--hb-e-primary-rgb), 0.12);
      color: var(--hb-e-primary);
      border: 1px solid rgba(var(--hb-e-primary-rgb), 0.25);
      border-radius: 6px;
      padding: 2px 8px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      font-family: 'Inter', sans-serif;
    }

    .empresa-header__right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .empresa-header__icon-btn {
      position: relative;
      background: var(--hb-e-surface-active);
      border: 1px solid var(--hb-e-border);
      border-radius: 9px;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: var(--hb-e-text-sec);
      transition: all 0.15s;

      &:hover {
        border-color: var(--hb-e-border-strong);
        color: var(--hb-e-text);
      }
    }

    .empresa-header__notif-dot {
      position: absolute;
      top: 6px; right: 6px;
      width: 7px; height: 7px;
      border-radius: 50%;
      background: #F59E0B;
      border: 2px solid #000;
    }

    .empresa-header__avatar {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: linear-gradient(135deg, #F59E0B, #F97316);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 700;
      font-size: 12px;
      font-family: 'Inter', sans-serif;
      flex-shrink: 0;
    }

    .empresa-header__user-info {
      display: flex;
      flex-direction: column;
      line-height: 1;
    }

    .empresa-header__user-name {
      color: var(--hb-e-text);
      font-size: 12px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
    }

    .empresa-header__user-role {
      color: var(--hb-e-text-muted);
      font-size: 10px;
      margin-top: 2px;
      font-family: 'Inter', sans-serif;
    }
  `],
})
export class EmpresaHeaderComponent {
  readonly cfg = inject(EmpresaConfigService);
  private auth = inject(AuthService);

  readonly userRole = computed(() => {
    const user = this.auth.getCurrentUser() as any;
    const rol = user?.rol ?? user?.role;
    if (rol === 'SuperAdmin') return 'SuperAdmin';
    if (rol === 'Administrador') return 'Administrador';
    return 'Usuario';
  });
}
