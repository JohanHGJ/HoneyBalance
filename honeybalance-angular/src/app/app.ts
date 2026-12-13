import { Component, OnInit, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { devLog } from './core/utils/logger.util';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { MatDialogModule } from '@angular/material/dialog';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { AvisoSinConexionComponent } from './shared/components/aviso-sin-conexion/aviso-sin-conexion.component';
import { AvisoVersionComponent } from './shared/components/aviso-version/aviso-version.component';
import { ColaMovimientosService } from './features/transacciones/services/cola-movimientos.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, HeaderComponent, MatDialogModule, AvisoSinConexionComponent, AvisoVersionComponent],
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
    // Se crea al arrancar para enviar lo que quedó pendiente, se abra la pantalla que se abra.
    inject(ColaMovimientosService);

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((event) => {
        this.showPublicLayout.set(
          !event.url.startsWith('/dashboard') &&
          !event.url.startsWith('/empresa') &&
          !event.url.startsWith('/admin'),
        );
      });
  }

  ngOnInit(): void {
    this.authService.refreshAuthState();
    devLog('Estado de autenticación inicializado desde localStorage');
  }
}
