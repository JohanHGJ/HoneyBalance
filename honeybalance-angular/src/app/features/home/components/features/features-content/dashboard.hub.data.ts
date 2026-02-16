export interface HubRow {
  label: string;
  amount: string;
  type: 'income' | 'expense';
  highlighted: boolean;
}

export interface HubBadge {
  icon: string;
  text: string;
}

export interface HubData {
  title: string;
  value: string;
  icon: string;
  rows: HubRow[];
  badge: HubBadge;
}

export const HUB_DATA: HubData = {
  title: 'HONEYBALANCE',
  value: '$6,300',
  icon: 'trending-up',
  rows: [
    { label: 'Ingresos', amount: '+$24,500', type: 'income', highlighted: true },
    { label: 'Gastos', amount: '-$18,200', type: 'expense', highlighted: false },
  ],
  badge: { icon: 'arrow-up-right', text: 'Utilidad neta mensual' },
};
