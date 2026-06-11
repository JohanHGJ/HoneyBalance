import { Component, OnInit, ChangeDetectionStrategy, signal } from '@angular/core';
import { devLog } from './core/utils/logger.util';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { MatDialogModule } from '@angular/material/dialog';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, MatDialogModule],
  templateUrl: './app.html',
})
export class App implements OnInit {
  title = 'HoneyBalance';
  readonly showPublicLayout = signal(true);

  constructor(
    private router: Router,
    private authService: AuthService,
    private themeService: ThemeService,
  ) {
    this.themeService.init();

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((event: any) => {
        this.showPublicLayout.set(
          !event.url.startsWith('/dashboard') &&
          !event.url.startsWith('/empresa') &&
          !event.url.startsWith('/admin'),
        );
      });
  }

  ngOnInit(): void {
    this.authService.refreshAuthState();
    devLog('🔐 Estado de autenticación inicializado desde localStorage');
  }
}
