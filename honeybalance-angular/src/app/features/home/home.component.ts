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

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    HeroComponent,
    FeaturesComponent,
    WhyUseComponent,
    HowItWorksComponent,
    TestimonialsComponent,
    CtaSectionComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  constructor() {}
}
