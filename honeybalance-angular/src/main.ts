import { bootstrapApplication } from '@angular/platform-browser';

// Iconify web component + offline Lucide registry
import 'iconify-icon';
import './app/shared/components/icon/iconify-lucide.registry';

import { appConfig } from './app/app.config';
import { App } from './app/app';

// Chart.js registration is handled by provideCharts(withDefaultRegisterables()) in app.config.ts

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
