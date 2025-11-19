import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/services/api.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, LogoComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-[#0F0F0F] via-[#1C1C1C] to-[#0F0F0F]">
      <!-- Header Privado (Dashboard) -->
      <header class="bg-[#111111] border-b border-[#FFD8A9]/15 sticky top-0 z-50">
        <div class="container mx-auto px-4 md:px-8 lg:px-24">
          <div class="flex items-center justify-between h-20">
            <!-- Logo + Nombre -->
            <div class="flex items-center gap-3 cursor-pointer" (click)="goHome()">
              <app-logo className="w-11 h-11"></app-logo>
              <span class="font-titulo text-[#FFD8A9] text-lg font-semibold">HoneyBalance</span>
            </div>

            <!-- Usuario + Botón Cerrar Sesión -->
            <div class="flex items-center gap-4">
              <!-- Nombre del usuario -->
              @if (user) {
              <div
                class="hidden md:flex items-center gap-2 px-4 py-2 bg-[#FFD8A9]/10 rounded-lg border border-[#FFD8A9]/20"
              >
                <svg
                  class="w-5 h-5 text-[#FFD8A9]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  ></path>
                </svg>
                <span class="text-[#FFD8A9] font-semibold text-sm">{{
                  user.name || user.email
                }}</span>
              </div>
              }

              <!-- Botón Cerrar Sesión -->
              <button
                (click)="onLogout()"
                class="px-6 py-2.5 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] rounded-lg font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 transition-all duration-200 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD8A9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="container mx-auto px-4 py-16">
        <div class="max-w-4xl mx-auto">
          <!-- Success Message -->
          <div
            class="bg-gradient-to-br from-[#1C1C1C]/90 to-[#0F0F0F]/90 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 p-8 mb-8 relative overflow-hidden"
          >
            <!-- Decorative glow effects -->
            <div
              class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
            ></div>
            <div
              class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
            ></div>

            <div class="relative text-center">
              <!-- Success Icon -->
              <div
                class="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-[#FFD8A9]/20 to-[#EBA94E]/20 mb-6"
              >
                <svg
                  class="w-10 h-10 text-[#FFD8A9]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
              </div>

              <h2
                class="text-4xl font-bold mb-4 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
              >
                ¡Login Exitoso! 🎉
              </h2>
              <p class="text-[#F9F9F9]/70 text-lg mb-6">
                Bienvenido de nuevo, has iniciado sesión correctamente
              </p>
            </div>
          </div>

          <!-- User Info Card -->
          @if (user) {
          <div
            class="bg-gradient-to-br from-[#1C1C1C]/80 to-[#0F0F0F]/80 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 p-8"
          >
            <h3 class="text-2xl font-bold text-[#FFD8A9] mb-6">Información del Usuario</h3>

            <div class="space-y-4">
              <div
                class="flex items-center gap-4 p-4 bg-[#0F0F0F]/50 rounded-xl border border-[#FFD8A9]/10"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] flex items-center justify-center"
                >
                  <span class="text-[#0F0F0F] font-bold text-xl">{{
                    getInitials(user.name || user.email)
                  }}</span>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-[#F9F9F9]/60">Nombre</p>
                  <p class="text-[#F9F9F9] font-semibold">{{ user.name || 'Usuario' }}</p>
                </div>
              </div>

              <div
                class="flex items-center gap-4 p-4 bg-[#0F0F0F]/50 rounded-xl border border-[#FFD8A9]/10"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 rounded-full bg-[#FFD8A9]/20 flex items-center justify-center"
                >
                  <svg
                    class="w-6 h-6 text-[#FFD8A9]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    ></path>
                  </svg>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-[#F9F9F9]/60">Email</p>
                  <p class="text-[#F9F9F9] font-semibold">{{ user.email }}</p>
                </div>
              </div>

              <div
                class="flex items-center gap-4 p-4 bg-[#0F0F0F]/50 rounded-xl border border-[#FFD8A9]/10"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 rounded-full bg-[#FFD8A9]/20 flex items-center justify-center"
                >
                  <svg
                    class="w-6 h-6 text-[#FFD8A9]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                    ></path>
                  </svg>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-[#F9F9F9]/60">Estado de Sesión</p>
                  <p class="text-[#FFD8A9] font-semibold">✓ Activa</p>
                </div>
              </div>
            </div>
          </div>
          }

          <!-- Quick Actions -->
          <div class="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              (click)="goHome()"
              class="p-6 bg-gradient-to-br from-[#1C1C1C]/80 to-[#0F0F0F]/80 backdrop-blur-xl rounded-xl border border-[#FFD8A9]/20 hover:border-[#FFD8A9]/40 transition-all group"
            >
              <div class="flex items-center gap-4">
                <div
                  class="w-12 h-12 rounded-full bg-[#FFD8A9]/20 flex items-center justify-center group-hover:bg-[#FFD8A9]/30 transition-colors"
                >
                  <svg
                    class="w-6 h-6 text-[#FFD8A9]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                    ></path>
                  </svg>
                </div>
                <div class="text-left">
                  <p class="text-[#F9F9F9] font-semibold">Ir al Inicio</p>
                  <p class="text-[#F9F9F9]/60 text-sm">Volver a la página principal</p>
                </div>
              </div>
            </button>

            <button
              (click)="onLogout()"
              class="p-6 bg-gradient-to-br from-[#1C1C1C]/80 to-[#0F0F0F]/80 backdrop-blur-xl rounded-xl border border-[#EBA94E]/20 hover:border-[#EBA94E]/40 transition-all group"
            >
              <div class="flex items-center gap-4">
                <div
                  class="w-12 h-12 rounded-full bg-[#EBA94E]/20 flex items-center justify-center group-hover:bg-[#EBA94E]/30 transition-colors"
                >
                  <svg
                    class="w-6 h-6 text-[#EBA94E]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    ></path>
                  </svg>
                </div>
                <div class="text-left">
                  <p class="text-[#F9F9F9] font-semibold">Cerrar Sesión</p>
                  <p class="text-[#F9F9F9]/60 text-sm">Salir de tu cuenta</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);

  user: User | null = null;

  ngOnInit(): void {
    // Obtener el usuario actual
    this.authService.getUser().subscribe({
      next: (user: any) => {
        this.user = user;
        if (!user) {
          // Si no hay usuario, redirigir al home
          this.router.navigate(['/']);
        }
      },
      error: () => {
        // En caso de error, redirigir al home
        this.router.navigate(['/']);
      },
    });
  }

  getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
