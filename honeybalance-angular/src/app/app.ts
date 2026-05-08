import { Component, OnInit } from '@angular/core';
import { devLog } from './core/utils/logger.util';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, MatDialogModule, CommonModule],
  templateUrl: './app.html',
})
export class App implements OnInit {
  title = 'HoneyBalance';
  showPublicLayout = true;

  constructor(
    private router: Router,
    private authService: AuthService,
    private themeService: ThemeService,
  ) {
    // Aplicar tema guardado antes del primer render para evitar flash
    this.themeService.init();

    // Detectar cambios de ruta para controlar qué layout mostrar
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((event: any) => {
        this.showPublicLayout = !event.url.startsWith('/dashboard') && !event.url.startsWith('/empresa');
      });
  }

  ngOnInit(): void {
    // Inicializar estado de autenticación desde localStorage al cargar la app
    this.authService.refreshAuthState();
    devLog('🔐 Estado de autenticación inicializado desde localStorage');
  }
}
