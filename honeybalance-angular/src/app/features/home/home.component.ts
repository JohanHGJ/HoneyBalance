import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HeroComponent,
  WhyUseComponent,
  HowItWorksComponent,
  TestimonialsComponent,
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
    WhyUseComponent,
    HowItWorksComponent,
    TestimonialsComponent,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  constructor() {}
}
