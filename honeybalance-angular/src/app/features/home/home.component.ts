import { Component, ChangeDetectionStrategy } from '@angular/core';
import {
  HeroComponent,
  GastosDemoComponent,
  MetasAhorroComponent,
  EntornosComponent,
} from './components';
import { AnimatedBackgroundComponent } from './components/hero/animated-background.component';
import { LandingFooterComponent } from './components/landing-footer/landing-footer.component';

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AnimatedBackgroundComponent,
    HeroComponent,
    GastosDemoComponent,
    MetasAhorroComponent,
    EntornosComponent,
    LandingFooterComponent,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent {}
