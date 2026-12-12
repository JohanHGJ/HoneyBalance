import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Transaccion } from '../../../services/dashboard-personal.service';
import { getCategoryIcon } from '../../../utils/category-icons';
import { HbIconComponent } from '../../../../../shared/components/icon/hb-icon.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-transacciones-recientes',
  standalone: true,
  imports: [CommonModule, RouterLink, HbIconComponent],
  templateUrl: './transacciones-recientes.component.html',
  styleUrl: './transacciones-recientes.component.scss',
})
export class TransaccionesRecientesComponent {
  @Input() transacciones: Transaccion[] = [];

  getCategoryIcon = getCategoryIcon;

  isIngreso(t: Transaccion): boolean {
    return t.monto > 0;
  }

  formatMonto(t: Transaccion): string {
    const abs = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(Math.abs(t.monto));

    return t.monto > 0 ? `+${abs}` : `-${abs.replace('-', '')}`;
  }

  iconBg(t: Transaccion): string {
    return t.monto > 0 ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)';
  }

  iconColor(t: Transaccion): string {
    return t.monto > 0 ? '#10B981' : '#F43F5E';
  }
}
