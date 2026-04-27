import { bootstrapApplication } from '@angular/platform-browser';
import '@dotlottie/player-component';

// Iconify web component + offline Lucide registry
import 'iconify-icon';
import './app/shared/components/icon/iconify-lucide.registry';

import { appConfig } from './app/app.config';
import { App } from './app/app';
import { Chart, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
