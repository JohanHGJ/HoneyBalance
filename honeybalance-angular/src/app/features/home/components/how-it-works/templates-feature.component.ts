import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface EntornoTool {
  id: string;
  name: string;
  description: string;
  iconType: string;
  iconColor: string;
  bgColor: string;
  badge?: number;
}

@Component({
  selector: 'app-templates-feature',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './templates-feature.component.html',
  styleUrls: ['./templates-feature.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplatesFeatureComponent {
  readonly tools: EntornoTool[] = [
    {
      id: 'presupuesto',
      name: 'Presupuesto 50/30/20',
      description: 'Distribuye tus ingresos entre necesidades, deseos y ahorro con la regla de oro.',
      iconType: 'calculator',
      iconColor: '#9ca3af',
      bgColor: 'rgba(156,163,175,0.12)',
    },
    {
      id: 'ahorro',
      name: 'Calculadora de Ahorro',
      description: 'Plan de ahorro con interés compuesto para alcanzar tu meta en el tiempo deseado.',
      iconType: 'dollar',
      iconColor: '#22c55e',
      bgColor: 'rgba(34,197,94,0.12)',
      badge: 1,
    },
    {
      id: 'deudas',
      name: 'Eliminador de Deudas',
      description: 'Compara las estrategias Avalancha y Bola de Nieve para quedar libre de deudas.',
      iconType: 'credit-card',
      iconColor: '#f43f5e',
      bgColor: 'rgba(244,63,94,0.12)',
    },
    {
      id: 'hormiga',
      name: 'Gastos Hormiga',
      description: 'Descubre el impacto real de los pequeños gastos y su costo de oportunidad.',
      iconType: 'trending-up',
      iconColor: '#f6c667',
      bgColor: 'rgba(246,198,103,0.12)',
    },
    {
      id: 'emergencia',
      name: 'Fondo de Emergencia',
      description: 'Calcula tu colchón ideal según tu perfil laboral y gastos esenciales.',
      iconType: 'shield',
      iconColor: '#3b82f6',
      bgColor: 'rgba(59,130,246,0.12)',
    },
    {
      id: 'suscripciones',
      name: 'Control de Suscripciones',
      description: 'Audita todas tus suscripciones, detecta duplicados y optimiza tu gasto.',
      iconType: 'refresh',
      iconColor: '#a855f7',
      bgColor: 'rgba(168,85,247,0.12)',
    },
  ];
}
