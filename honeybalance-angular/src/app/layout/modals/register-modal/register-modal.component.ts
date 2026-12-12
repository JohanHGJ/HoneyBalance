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
  templateUrl: './register-modal.component.html',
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
