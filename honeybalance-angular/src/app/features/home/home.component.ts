import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HeroComponent,
  FeaturesComponent,
  WhyUseComponent,
  HowItWorksComponent,
  TestimonialsComponent,
  CtaSectionComponent,
} from './components';
import { AnimatedBackgroundComponent } from './components/hero/animated-background.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    AnimatedBackgroundComponent,
    HeroComponent,
    FeaturesComponent,
    WhyUseComponent,
    HowItWorksComponent,
    TestimonialsComponent,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  constructor() {}
}
