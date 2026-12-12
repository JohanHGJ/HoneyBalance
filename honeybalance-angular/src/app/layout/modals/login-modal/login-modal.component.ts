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
  templateUrl: './login-modal.component.html',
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
