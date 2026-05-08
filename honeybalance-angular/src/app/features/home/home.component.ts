import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  HeroComponent,
  WhyUseComponent,
  HowItWorksComponent,
  TestimonialsComponent,
} from './components';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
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
