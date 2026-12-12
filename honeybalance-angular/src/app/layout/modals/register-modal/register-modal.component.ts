import {
  Component,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  AfterViewInit,
  OnDestroy,
  NgZone,
} from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { LoginModalComponent } from '../login-modal/login-modal.component';
import { finalize } from 'rxjs/operators';
import { emailValidator, getEmailError } from '../../../shared/validators/email.validator';
import { environment } from '../../../../environments/environment';
import { cargarScript, SCRIPT_RECAPTCHA } from '../../../core/utils/cargar-script';

declare const grecaptcha: {
  render: (container: string | HTMLElement, options: object) => number;
  reset: (widgetId?: number) => void;
  getResponse: (widgetId?: number) => string;
};

@Component({
  selector: 'app-register-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  animations: [
    trigger('fadeScale', [
      state('in', style({ opacity: 1, transform: 'scale(1)' })),
      state('out', style({ opacity: 0, transform: 'scale(0.92)' })),
      transition('void => in', [
        style({ opacity: 0, transform: 'scale(0.92)' }),
        animate('400ms ease-in-out'),
      ]),
      transition('in => out', [animate('400ms ease-in-out')]),
    ]),
  ],
  template: `
    <div
      [@fadeScale]="closing ? 'out' : 'in'"
      class="relative p-8 bg-gradient-to-br from-[#0F0F0F]/95 via-[#1C1C1C]/90 to-[#0F0F0F]/95 backdrop-blur-xl rounded-2xl border border-[#FFD8A9]/20 shadow-2xl"
    >
      <!-- Close (X) button -->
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
          Crear Cuenta
        </h2>
        <p class="text-[#F9F9F9]/60 mb-6 text-sm">Únete a HoneyBalance y simplifica tus finanzas</p>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90">Nombre</label>
            <input
              type="text"
              formControlName="name"
              class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm"
              placeholder="Tu nombre completo"
            />
            <p
              *ngIf="name?.invalid && (name?.dirty || name?.touched)"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              {{ name?.errors?.['required'] ? 'El nombre es obligatorio' : 'El nombre debe tener al menos 2 caracteres' }}
            </p>
          </div>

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
                placeholder="Crea una contraseña segura"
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
            <div *ngIf="showPwdHints" class="mt-2 grid grid-cols-2 gap-1">
              <span class="flex items-center gap-1 text-xs" [class.text-[#4ADE80]]="pwdReqLength" [class.text-[#F9F9F9]/40]="!pwdReqLength">
                <span class="inline-block w-1.5 h-1.5 rounded-full" [class.bg-[#4ADE80]]="pwdReqLength" [class.bg-[#F9F9F9]/30]="!pwdReqLength"></span>
                Mín. 8 caracteres
              </span>
              <span class="flex items-center gap-1 text-xs" [class.text-[#4ADE80]]="pwdReqUpper" [class.text-[#F9F9F9]/40]="!pwdReqUpper">
                <span class="inline-block w-1.5 h-1.5 rounded-full" [class.bg-[#4ADE80]]="pwdReqUpper" [class.bg-[#F9F9F9]/30]="!pwdReqUpper"></span>
                Una mayúscula
              </span>
              <span class="flex items-center gap-1 text-xs" [class.text-[#4ADE80]]="pwdReqNumber" [class.text-[#F9F9F9]/40]="!pwdReqNumber">
                <span class="inline-block w-1.5 h-1.5 rounded-full" [class.bg-[#4ADE80]]="pwdReqNumber" [class.bg-[#F9F9F9]/30]="!pwdReqNumber"></span>
                Un número
              </span>
              <span class="flex items-center gap-1 text-xs" [class.text-[#4ADE80]]="pwdReqSymbol" [class.text-[#F9F9F9]/40]="!pwdReqSymbol">
                <span class="inline-block w-1.5 h-1.5 rounded-full" [class.bg-[#4ADE80]]="pwdReqSymbol" [class.bg-[#F9F9F9]/30]="!pwdReqSymbol"></span>
                Un símbolo
              </span>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[#FFD8A9]/90"
              >Confirmar contraseña</label
            >
            <div class="relative">
              <input
                [type]="showPassword ? 'text' : 'password'"
                formControlName="confirm"
                class="w-full px-4 py-3 rounded-xl bg-[#0F0F0F]/50 text-[#F9F9F9] placeholder-[#F9F9F9]/30 border border-[#FFD8A9]/20 focus:outline-none focus:border-[#FFD8A9]/60 focus:ring-2 focus:ring-[#FFD8A9]/20 transition-all backdrop-blur-sm pr-12"
                placeholder="Repite tu contraseña"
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
              *ngIf="passwordsDontMatch"
              class="text-[#EBA94E] text-xs mt-1.5 flex items-center gap-1"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Las contraseñas no coinciden
            </p>
          </div>

          <!-- reCAPTCHA v2 -->
          <div class="flex flex-col items-center gap-2 pt-1">
            <div
              id="hb-recaptcha"
              class="g-recaptcha-container overflow-hidden rounded-lg"
              style="min-height: 78px;"
            ></div>
            <p
              *ngIf="captchaError"
              class="text-[#EBA94E] text-xs flex items-center gap-1 self-start"
            >
              <span class="inline-block w-1 h-1 rounded-full bg-[#EBA94E]"></span>
              Debes completar el reCAPTCHA para continuar
            </p>
          </div>

          <button
            type="submit"
            [disabled]="registerForm.invalid || passwordsDontMatch || loading"
            class="w-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] text-[#0F0F0F] py-3 rounded-xl font-semibold hover:shadow-lg hover:shadow-[#FFD8A9]/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none transition-all duration-300 flex items-center justify-center gap-2 mt-2"
          >
            <span *ngIf="!loading">Crear cuenta</span>
            <span *ngIf="loading" class="inline-flex items-center gap-2">
              <span
                class="inline-block w-4 h-4 border-2 border-[#0F0F0F]/30 border-t-[#0F0F0F] rounded-full animate-spin"
              ></span>
              Procesando...
            </span>
          </button>
          <p class="text-center text-xs text-[#F9F9F9]/50 mt-3">
            ¿Ya tienes cuenta?
            <button
              type="button"
              (click)="openLogin()"
              class="text-[#FFD8A9] font-medium hover:text-[#EBA94E] underline decoration-transparent hover:decoration-[#FFD8A9] transition-colors"
            >
              Inicia Sesión aquí
            </button>
          </p>
        </form>
      </div>
    </div>
  `,
})
export class RegisterModalComponent implements AfterViewInit, OnDestroy {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<RegisterModalComponent>);
  private toastService = inject(ToastService);
  private auth = inject(AuthService);
  private dialog = inject(MatDialog);
  private cdr = inject(ChangeDetectorRef);
  private zone = inject(NgZone);

  registerForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, emailValidator()]],
    password: ['', [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\-_=+\[\]{}|;:,.<>?/\\'"~`]).{8,}$/),
    ]],
    confirm: ['', [Validators.required, Validators.minLength(8)]],
  });

  readonly getEmailError = getEmailError;

  loading = false;
  showPassword = false;
  closing = false;
  captchaToken: string | null = null;
  captchaError = false;
  private captchaWidgetId: number | null = null;

  get name() { return this.registerForm.get('name'); }
  get email() { return this.registerForm.get('email'); }
  get password() { return this.registerForm.get('password'); }
  get confirm() { return this.registerForm.get('confirm'); }

  get passwordsDontMatch() {
    const p = this.password?.value;
    const c = this.confirm?.value;
    return p && c && p !== c;
  }

  get pwdReqLength()  { return (this.password?.value?.length ?? 0) >= 8; }
  get pwdReqUpper()   { return /[A-Z]/.test(this.password?.value ?? ''); }
  get pwdReqNumber()  { return /\d/.test(this.password?.value ?? ''); }
  get pwdReqSymbol()  { return /[!@#$%^&*()\-_=+\[\]{}|;:,.<>?/\\'"~`]/.test(this.password?.value ?? ''); }
  get showPwdHints()  { return this.password?.dirty || this.password?.touched; }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.initCaptcha());
  }

  ngOnDestroy(): void {
    this.captchaToken = null;
    this.captchaWidgetId = null;
  }

  private initCaptcha(): void {
    cargarScript(SCRIPT_RECAPTCHA).catch(() => undefined);
    const tryRender = () => {
      const container = document.getElementById('hb-recaptcha');
      if (!container) return;

      if (typeof grecaptcha !== 'undefined' && grecaptcha.render) {
        this.captchaWidgetId = grecaptcha.render(container, {
          sitekey: environment.recaptchaSiteKey,
          theme: 'dark',
          callback: (token: string) => {
            this.zone.run(() => {
              this.captchaToken = token;
              this.captchaError = false;
              this.cdr.markForCheck();
            });
          },
          'expired-callback': () => {
            this.zone.run(() => {
              this.captchaToken = null;
              this.cdr.markForCheck();
            });
          },
          'error-callback': () => {
            this.zone.run(() => {
              this.captchaToken = null;
              this.cdr.markForCheck();
            });
          },
        });
      } else {
        setTimeout(tryRender, 300);
      }
    };
    setTimeout(tryRender, 100);
  }

  onSubmit() {
    if (!this.captchaToken) {
      this.captchaError = true;
      this.cdr.markForCheck();
      return;
    }

    if (this.registerForm.valid && !this.passwordsDontMatch) {
      this.loading = true;
      this.auth
        .register({
          nombreCompleto: (this.name?.value as string) ?? '',
          email: (this.email?.value as string) ?? '',
          password: (this.password?.value as string) ?? '',
          recaptchaToken: this.captchaToken,
        })
        .pipe(finalize(() => { this.loading = false; this.cdr.markForCheck(); }))
        .subscribe({
          next: () => {
            this.toastService.success('¡Cuenta creada con éxito! Ya puedes iniciar sesión');
            this.dialogRef.close(true);
            setTimeout(() => {
              this.dialog.open(LoginModalComponent, {
                panelClass: 'custom-dialog-container',
                width: '100%',
                maxWidth: '480px',
                autoFocus: false,
                restoreFocus: false,
                enterAnimationDuration: '400ms',
                exitAnimationDuration: '400ms',
              });
            }, 300);
          },
          error: (err) => {
            let errorMessage = 'Error al crear la cuenta';
            if (err.status === 400) {
              errorMessage = err.error?.mensaje || 'Datos de registro inválidos';
            } else if (err.status === 409 || err.error?.mensaje?.includes('existe')) {
              errorMessage = 'Este email ya está registrado. ¿Quieres iniciar sesión?';
            } else if (err.status === 500) {
              errorMessage = 'Error del servidor. Por favor, intenta más tarde';
            } else if (err.message) {
              errorMessage = err.message;
            }
            this.toastService.error(errorMessage);
            this.registerForm.markAllAsTouched();
            if (this.captchaWidgetId !== null && typeof grecaptcha !== 'undefined') {
              grecaptcha.reset(this.captchaWidgetId);
              this.captchaToken = null;
            }
            this.cdr.markForCheck();
            console.error('Error de registro:', err);
          },
        });
    } else {
      this.toastService.error('Revisa los datos del formulario');
      this.registerForm.markAllAsTouched();
      this.cdr.markForCheck();
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  close() {
    this.dialogRef.close();
  }

  openLogin() {
    if (this.closing) return;
    this.closing = true;
    setTimeout(() => {
      this.dialogRef.close();
      this.dialog.open(LoginModalComponent, {
        panelClass: 'custom-dialog-container',
        width: '100%',
        maxWidth: '480px',
        autoFocus: false,
        restoreFocus: false,
        enterAnimationDuration: '400ms',
        exitAnimationDuration: '400ms',
      });
    }, 400);
  }
}
