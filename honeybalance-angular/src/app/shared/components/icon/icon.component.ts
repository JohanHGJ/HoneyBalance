import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [CommonModule],
  styles: [`:host{display:inline-flex;line-height:0} svg{display:block}`],
  template: `
    <!-- Zap -->
    <svg *ngIf="name === 'zap'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <path [style.stroke]="color" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
        d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>
    </svg>

    <!-- Dollar Sign -->
    <svg *ngIf="name === 'dollar-sign'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <line [style.stroke]="color" x1="12" x2="12" y1="2" y2="22" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>

    <!-- Smartphone -->
    <svg *ngIf="name === 'smartphone'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <rect [style.stroke]="color" width="14" height="20" x="5" y="2" rx="2" ry="2" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M12 18h.01" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>

    <!-- Heart -->
    <svg *ngIf="name === 'heart'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <path [style.stroke]="color" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>

    <!-- Trending Up -->
    <svg *ngIf="name === 'trending-up'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <polyline [style.stroke]="color" points="22 7 13.5 15.5 8.5 10.5 2 17" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline [style.stroke]="color" points="16 7 22 7 22 13" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>

    <!-- Receipt -->
    <svg *ngIf="name === 'receipt'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <path [style.stroke]="color" d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M12 17.5v-11" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>

    <!-- Package -->
    <svg *ngIf="name === 'package'" xmlns="http://www.w3.org/2000/svg" [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" aria-hidden="true">
      <path [style.stroke]="color" d="m7.5 4.27 9 5.15" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="m3.3 7 8.7 5 8.7-5" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path [style.stroke]="color" d="M12 22V12" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `,
})
export class IconComponent {
  @Input() name!: string;
  @Input() color: string = '#F9F9F9';
  @Input() size: number = 28;
}
