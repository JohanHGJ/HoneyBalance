import {
  Component, inject, ChangeDetectionStrategy, ChangeDetectorRef,
  AfterViewInit, OnDestroy, ViewChild, ElementRef, PLATFORM_ID, NgZone,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { GoogleAuthService } from '../../../core/services/google-auth.service';
import { cargarScript, SCRIPT_GOOGLE_IDENTITY } from '../../../core/utils/cargar-script';
import { RegisterModalComponent } from '../register-modal/register-modal.component';
import { ForgotPasswordModalComponent } from '../forgot-password-modal/forgot-password-modal.component';
import { finalize } from 'rxjs/operators';
import { emailValidator, getEmailError } from '../../../shared/validators/email.validator';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      // entrada consistente
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      // salida consistente
      transition('in => out', [animate('400ms ease-in-out')]),
    ]),
  ],
  template: `
    <div
      [@fadeScale]="closing ? 'out' : 'in'"
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl"
    >
      <!-- Close (X) button - solo en esta modal -->
      <button
        type="button"
        (click)="close()"
        aria-label="Cerrar"
        class="absolute top-2 right-2 w-7 h-7 rounded-lg text-[#F9F9F9]/70 text-[20px] hover:text-[#FFD8A9] hover:bg-[#0F0F0F]/70 transition-colors flex items-center justify-center"
      >
        x
      </button>
      <!-- Decorative glow effects -->
      <div
        class="absolute -top-20 -right-20 w-40 h-40 bg-[#FFD8A9]/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-20 -left-20 w-40 h-40 bg-[#EBA94E]/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <div class="relative">
        <h2
          class="text-3xl font-bold mb-2 bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] bg-clip-text text-transparent"
        >
          Iniciar Sesión
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">Accede a tu cuenta de HoneyBalance</p>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Email</label>
            <input
              type="email"
              formControlName="email"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
              placeholder="tu@email.com"
            />
            <p
              *ngIf="email?.invalid && (email?.dirty || email?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              {{ getEmailError(email!) }}
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Contraseña</label>
            <div class="relative">
              <input
                [type]="showPassword ? 'text' : 'password'"
                formControlName="password"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm pr-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[#F9F9F9]/50 hover:text-[#FFD8A9] transition-colors text-xs font-medium"
                (click)="togglePassword()"
                aria-label="Mostrar u ocultar contraseña"
              >
                {{ showPassword ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
            <p
              *ngIf="password?.invalid && (password?.dirty || password?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              La contraseña es obligatoria
            </p>
            <button
              type="button"
              (click)="onForgotPassword()"
              class="mt-2 text-xs font-medium text-[#F9F9F9]/40 hover:text-[#FFD8A9] transition-colors underline decoration-[#F9F9F9]/30 hover:decoration-[#FFD8A9]"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          <button
            type="submit"
            [disabled]="loginForm.invalid || loading"
            class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2 mt-6"
          >
            <span *ngIf="!loading">Iniciar Sesión</span>
            <span *ngIf="loading" class="inline-flex items-center gap-2">
              <span
                class="inline-block w-4 h-4 border-2 border-[#0F0F0F]/30 border-t-[#0F0F0F] rounded-full animate-spin"
              ></span>
              Procesando...
            </span>
          </button>
          <!-- Separador -->
          <div class="flex items-center gap-3 mt-2">
            <div class="flex-1 h-px bg-[#FFD8A9]/15"></div>
            <span class="text-[#F9F9F9]/35 text-xs">o continúa con</span>
            <div class="flex-1 h-px bg-[#FFD8A9]/15"></div>
          </div>

          <!-- Botón Google (patrón overlay: botón visual + GIS invisible encima) -->
          <div class="relative w-full h-12 rounded-xl overflow-hidden">
            <!-- Capa visual (no interactiva) -->
            <div
              class="absolute inset-0 flex items-center justify-center gap-3 border border-[#FFD8A9]/20 bg-[#0F0F0F]/40 text-[#F9F9F9]/85 text-sm font-medium rounded-xl pointer-events-none"
              [class.opacity-50]="loadingGoogle"
            >
              <ng-container *ngIf="!loadingGoogle">
                <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continuar con Google
              </ng-container>
              <ng-container *ngIf="loadingGoogle">
                <span class="inline-block w-4 h-4 border-2 border-[#F9F9F9]/30 border-t-[#F9F9F9] rounded-full animate-spin"></span>
                Conectando con Google...
              </ng-container>
            </div>
            <!-- Overlay GIS: invisible pero captura el click real de Google -->
            <div
              #gsiOverlay
              class="absolute inset-0 overflow-hidden"
              style="opacity: 0.01"
              [style.pointer-events]="loadingGoogle ? 'none' : 'all'"
            ></div>
          </div>

          <p class="text-center text-xs text-[#F9F9F9]/50 mt-3">
            ¿No tienes cuenta?
            <button
              type="button"
              (click)="openRegister()"
              class="text-[#FFD8A9] font-medium hover:text-[#EBA94E] underline decoration-transparent hover:decoration-[#FFD8A9] transition-colors"
            >
              Regístrate aquí
            </button>
          </p>
        </form>
      </div>
    </div>
  `,
})
export class LoginModalComponent implements AfterViewInit, OnDestroy {
  @ViewChild('gsiOverlay') private gsiOverlay!: ElementRef<HTMLDivElement>;

  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<LoginModalComponent>);
  private toastService = inject(ToastService);
  private auth = inject(AuthService);
  private googleAuth = inject(GoogleAuthService);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);
  private platformId = inject(PLATFORM_ID);

  loginForm = this.fb.group({
    email: ['', [Validators.required, emailValidator()]],
    password: ['', Validators.required],
  });

  readonly getEmailError = getEmailError;

  loading = false;
  loadingGoogle = false;
  showPassword = false;
  closing = false; // estado para animación de salida

  get email() {
    return this.loginForm.get('email');
  }
  get password() {
    return this.loginForm.get('password');
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.loading = true;
      this.auth
        .login({
          email: (this.email?.value as string) ?? '',
          password: (this.password?.value as string) ?? '',
        })
        .pipe(finalize(() => (this.loading = false)))
        .subscribe({
          next: () => {
            // Cerrar modal inmediatamente
            this.dialogRef.close(true);

            // Redirigir al dashboard (el toast ya se muestra desde AuthService)
            this.router.navigate(['/dashboard']);
          },
          error: (err) => {
            // Extraer mensaje específico del backend
            let errorMessage = 'Error al iniciar sesión';

            if (err.status === 401) {
              errorMessage = 'Credenciales inválidas. Verifica tu email y contraseña';
            } else if (err.status === 404) {
              errorMessage = 'Usuario no encontrado. ¿Necesitas registrarte?';
            } else if (err.status === 400) {
              errorMessage = err.error?.mensaje || 'Datos de login incorrectos';
            } else if (err.status === 500) {
              errorMessage = 'Error del servidor. Por favor, intenta más tarde';
            } else if (err.message) {
              errorMessage = err.message;
            }

            this.toastService.error(errorMessage);
            this.loginForm.markAllAsTouched();
            console.error('Error de login:', err);
          },
        });
    } else {
      this.toastService.error('Por favor completa todos los campos correctamente');
      this.loginForm.markAllAsTouched();
    }
  }

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    cargarScript(SCRIPT_GOOGLE_IDENTITY).catch(() => undefined);

    const tryRender = () => {
      if (window.google?.accounts?.id) {
        this.googleAuth.renderButton(this.gsiOverlay.nativeElement);

        // Cuando GIS devuelva el token, procesarlo
        this.googleAuth.waitForCredential().then((idToken) => {
          this.ngZone.run(() => {
            this.loadingGoogle = true;
            this.cdr.markForCheck();

            this.auth.loginWithGoogleToken(idToken).subscribe({
              next: () => {
                this.dialogRef.close(true);
                this.router.navigate(['/dashboard']);
              },
              error: (err) => {
                this.loadingGoogle = false;
                this.cdr.markForCheck();
                const msg = err?.error?.message || err?.message || 'Error al autenticar con Google';
                this.toastService.error(msg);
              },
            });
          });
        }).catch((err: Error) => {
          if (err.message === 'popup_closed_by_user') return;
          this.ngZone.run(() => {
            this.toastService.error(err.message || 'Error al conectar con Google');
          });
        });
      } else {
        setTimeout(tryRender, 300);
      }
    };

    tryRender();
  }

  ngOnDestroy(): void {
    this.googleAuth.cancelPending();
  }

  onGoogleLogin() { /* El click lo maneja el overlay GIS directamente */ }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  // Cerrar modal (utilizado por el botón X)
  close() {
    this.googleAuth.cancelPending();
    this.dialogRef.close();
  }

  onForgotPassword() {
    // Cerrar login y abrir modal de recuperación
    if (this.closing) return;
    this.closing = true;
    this.googleAuth.cancelPending();
    setTimeout(() => {
      this.dialogRef.close();
      this.dialog.open(ForgotPasswordModalComponent, {
        panelClass: 'custom-dialog-container',
        width: '100%',
        maxWidth: '500px',
        enterAnimationDuration: '600ms',
        exitAnimationDuration: '600ms',
      });
    }, 600);
  }

  openRegister() {
    // Dispara animación de salida lenta y luego abre la modal de registro
    if (this.closing) return;
    this.closing = true;
    this.googleAuth.cancelPending();
    setTimeout(() => {
      // Cerramos login al finalizar la animación
      this.dialogRef.close();
      // Abrimos registro con duración de entrada personalizada
      this.dialog.open(RegisterModalComponent, {
        panelClass: 'custom-dialog-container',
        width: '100%',
        maxWidth: '480px',
        autoFocus: false,
        restoreFocus: false,
        enterAnimationDuration: '400ms',
        exitAnimationDuration: '400ms',
      });
    }, 400); // tiempo debe coincidir con la animación (400ms)
  }
}
