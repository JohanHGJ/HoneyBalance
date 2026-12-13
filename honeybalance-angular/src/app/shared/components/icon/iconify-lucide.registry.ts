import { addIcon } from 'iconify-icon';

// Lucide pack (offline): https://www.npmjs.com/package/@iconify/icons-lucide
import bug from '@iconify/icons-lucide/bug';
import mail from '@iconify/icons-lucide/mail';
import chevronDown from '@iconify/icons-lucide/chevron-down';
import user from '@iconify/icons-lucide/user';
import settings from '@iconify/icons-lucide/settings';
import logOut from '@iconify/icons-lucide/log-out';
import plus from '@iconify/icons-lucide/plus';
import trendingDown from '@iconify/icons-lucide/trending-down';
import trendingUp from '@iconify/icons-lucide/trending-up';
import arrowLeftRight from '@iconify/icons-lucide/arrow-left-right';
import receipt from '@iconify/icons-lucide/receipt';
import search from '@iconify/icons-lucide/search';
import loader2 from '@iconify/icons-lucide/loader-2';
import pencil from '@iconify/icons-lucide/pencil';
import trash2 from '@iconify/icons-lucide/trash-2';
import chevronLeft from '@iconify/icons-lucide/chevron-left';
import chevronRight from '@iconify/icons-lucide/chevron-right';
import alertTriangle from '@iconify/icons-lucide/alert-triangle';
import x from '@iconify/icons-lucide/x';
import arrowRight from '@iconify/icons-lucide/arrow-right';
import piggyBank from '@iconify/icons-lucide/piggy-bank';
import wallet from '@iconify/icons-lucide/wallet';
import target from '@iconify/icons-lucide/target';
import image from '@iconify/icons-lucide/image';
import barChart2 from '@iconify/icons-lucide/bar-chart-2';
import layoutDashboard from '@iconify/icons-lucide/layout-dashboard';
import creditCard from '@iconify/icons-lucide/credit-card';
import refreshCw from '@iconify/icons-lucide/refresh-cw';
import utensils from '@iconify/icons-lucide/utensils';
import car from '@iconify/icons-lucide/car';
import home from '@iconify/icons-lucide/home';
import gamepad2 from '@iconify/icons-lucide/gamepad-2';
import heartPulse from '@iconify/icons-lucide/heart-pulse';
import shoppingBag from '@iconify/icons-lucide/shopping-bag';
import bookOpen from '@iconify/icons-lucide/book-open';
import smartphone from '@iconify/icons-lucide/smartphone';
import laptop from '@iconify/icons-lucide/laptop';
import building2 from '@iconify/icons-lucide/building-2';
import plane from '@iconify/icons-lucide/plane';
import monitor from '@iconify/icons-lucide/monitor';
import dollarSign from '@iconify/icons-lucide/dollar-sign';
import areaChart from '@iconify/icons-lucide/area-chart';
import info from '@iconify/icons-lucide/info';
import scanLine from '@iconify/icons-lucide/scan-line';
import minus from '@iconify/icons-lucide/minus';

// Metas pack names (meta.model.ts)
import gamepad from '@iconify/icons-lucide/gamepad';
import heart from '@iconify/icons-lucide/heart';
import shirt from '@iconify/icons-lucide/shirt';
import graduationCap from '@iconify/icons-lucide/graduation-cap';
import briefcase from '@iconify/icons-lucide/briefcase';
import shield from '@iconify/icons-lucide/shield';

export function registerLucideIcons(): void {
  // Header / UI
  addIcon('lucide:bug', bug);
  addIcon('lucide:mail', mail);
  addIcon('lucide:chevron-down', chevronDown);
  // Alias: el pack no expone "user-round" en esta versión, usamos "user" manteniendo el name actual.
  addIcon('lucide:user-round', user);
  addIcon('lucide:settings', settings);
  addIcon('lucide:log-out', logOut);
  addIcon('lucide:x', x);

  // Transacciones
  addIcon('lucide:plus', plus);
  addIcon('lucide:trending-down', trendingDown);
  addIcon('lucide:trending-up', trendingUp);
  addIcon('lucide:arrow-left-right', arrowLeftRight);
  addIcon('lucide:receipt', receipt);
  addIcon('lucide:search', search);
  addIcon('lucide:loader-2', loader2);
  addIcon('lucide:pencil', pencil);
  addIcon('lucide:trash-2', trash2);
  addIcon('lucide:chevron-left', chevronLeft);
  addIcon('lucide:chevron-right', chevronRight);
  addIcon('lucide:alert-triangle', alertTriangle);
  addIcon('lucide:dollar-sign', dollarSign);
  addIcon('lucide:scan-line', scanLine);
  addIcon('lucide:minus', minus);

  // Dashboard
  addIcon('lucide:arrow-right', arrowRight);
  addIcon('lucide:piggy-bank', piggyBank);
  addIcon('lucide:wallet', wallet);
  addIcon('lucide:target', target);
  addIcon('lucide:image', image);
  addIcon('lucide:bar-chart-2', barChart2);
  addIcon('lucide:layout-dashboard', layoutDashboard);
  addIcon('lucide:credit-card', creditCard);
  addIcon('lucide:refresh-cw', refreshCw);
  addIcon('lucide:area-chart', areaChart);
  addIcon('lucide:info', info);

  // Categorías
  addIcon('lucide:utensils', utensils);
  addIcon('lucide:car', car);
  addIcon('lucide:home', home);
  addIcon('lucide:gamepad-2', gamepad2);
  addIcon('lucide:heart-pulse', heartPulse);
  addIcon('lucide:shopping-bag', shoppingBag);
  addIcon('lucide:book-open', bookOpen);
  addIcon('lucide:smartphone', smartphone);
  addIcon('lucide:laptop', laptop);
  addIcon('lucide:building-2', building2);
  addIcon('lucide:plane', plane);
  addIcon('lucide:monitor', monitor);

  // Metas (iconos sin sufijos)
  addIcon('lucide:gamepad', gamepad);
  addIcon('lucide:heart', heart);
  addIcon('lucide:shirt', shirt);
  addIcon('lucide:graduation-cap', graduationCap);
  // Alias: "refresh" no existe en Lucide, pero lo usamos en modelos legacy. Mapeamos a refresh-cw.
  addIcon('lucide:refresh', refreshCw);
  addIcon('lucide:briefcase', briefcase);
  addIcon('lucide:shield', shield);
}

// Auto-register on import (main.ts)
registerLucideIcons();
