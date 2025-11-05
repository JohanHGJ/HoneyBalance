import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex gap-1">
      <svg 
        *ngFor="let star of starsArray"
        xmlns="http://www.w3.org/2000/svg" 
        [attr.width]="size" 
        [attr.height]="size" 
        viewBox="0 0 24 24" 
        [attr.fill]="color"
        [attr.stroke]="color"
        stroke-width="2"
        stroke-linecap="round" 
        stroke-linejoin="round"
        class="star-icon"
        aria-hidden="true"
      >
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    </div>
  `,
  styles: [`
    .star-icon { transition: transform 0.2s ease-out; }
    .flex:hover .star-icon { transform: scale(1.1); }
  `]
})
export class StarRatingComponent {
  @Input() rating: number = 5;
  @Input() color: string = '#D4A11A';
  @Input() size: number = 20;
  
  get starsArray(): number[] {
    return Array(this.rating).fill(0);
  }
}
