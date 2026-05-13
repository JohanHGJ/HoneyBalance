import { Component, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';
import { AnimatedBackgroundComponent } from './features/home/components/hero/animated-background.component';
import { MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent, AnimatedBackgroundComponent, MatDialogModule, CommonModule],
  templateUrl: './app.html',
})
export class App implements OnInit {
  title = 'HoneyBalance';
  // Evita flash del canvas en /dashboard en carga directa
  showPublicLayout = typeof window !== 'undefined' ? !window.location.pathname.startsWith('/dashboard') : true;

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {
    // Detectar cambios de ruta para controlar qué layout mostrar
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        // Ocultar header/footer público en rutas autenticadas
        this.showPublicLayout = !event.url.includes('/dashboard');
      });
  }

  ngOnInit(): void {
    // Inicializar estado de autenticación desde localStorage al cargar la app
    this.authService.refreshAuthState();
  }
}
