import { bootstrapApplication } from '@angular/platform-browser';
import '@lottiefiles/lottie-player';
import '@dotlottie/player-component';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { Chart, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
