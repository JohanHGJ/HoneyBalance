import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../logo/logo.component';

@Component({
  selector: 'app-dashboard-header',
  standalone: true,
  imports: [CommonModule, LogoComponent],
  templateUrl: './dashboard-header.html',
  styleUrl: './dashboard-header.scss',
})
export class DashboardHeaderComponent {
  // Inputs
  userName = input<string>('Usuario HoneyBalance');
  userRole = input<string>('Administrador');
  userAvatar = input<string | null>(null);
  userInitials = input<string>('UH');

  // Outputs
  onThemeClick = output<void>();
  onLanguageClick = output<void>();
  onNotificationsClick = output<void>();
  onUserClick = output<void>();
}
