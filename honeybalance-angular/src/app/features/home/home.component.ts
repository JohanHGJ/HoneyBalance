import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HeroComponent,
  GastosDemoComponent,
  MetasAhorroComponent,
  EntornosComponent,
} from './components';
import { AnimatedBackgroundComponent } from './components/hero/animated-background.component';

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    AnimatedBackgroundComponent,
    HeroComponent,
    GastosDemoComponent,
    MetasAhorroComponent,
    EntornosComponent,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  constructor() {}
}
