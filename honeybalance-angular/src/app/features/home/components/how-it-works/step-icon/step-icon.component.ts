import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-step-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- UserPlus -->
    <svg *ngIf="name === 'user-plus'" xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0F0F0F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <line x1="19" x2="19" y1="8" y2="14"/>
      <line x1="22" x2="16" y1="11" y2="11"/>
    </svg>
    
    <!-- PenTool -->
    <svg *ngIf="name === 'pen-tool'" xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0F0F0F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"/>
      <path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a.5.5 0 0 0-.579.579l3.322 12.644a1 1 0 0 0 .776.746L13 17"/>
      <path d="m2.3 2.3 7.286 7.286"/>
      <circle cx="11" cy="11" r="2"/>
    </svg>
    
    <!-- BarChart3 -->
    <svg *ngIf="name === 'bar-chart-3'" xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#0F0F0F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 3v16a2 2 0 0 0 2 2h16"/>
      <path d="M18 17V9"/>
      <path d="M13 17V5"/>
      <path d="M8 17v-3"/>
    </svg>
  `
})
export class StepIconComponent {
  @Input() name!: string;
}
