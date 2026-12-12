import { AfterViewInit, Component, NgZone, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TextFieldModule } from '@angular/cdk/text-field';
import { ToastService } from '../../../core/services/toast.service';
import { MensajesContactoService } from '../../../core/services/mensajes-contacto.service';
import { finalize } from 'rxjs/operators';
import { emailValidator, getEmailError } from '../../../shared/validators/email.validator';
import { TokenService } from '../../../core/services/token.service';
import { environment } from '../../../../environments/environment';
import { cargarScript, SCRIPT_RECAPTCHA } from '../../../core/utils/cargar-script';

declare const grecaptcha: {
  render: (container: string | HTMLElement, options: object) => number;
  reset: (widgetId?: number) => void;
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-contact-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, TextFieldModule],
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
  templateUrl: './contact-modal.component.html',
})
export class ContactModalComponent implements AfterViewInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<ContactModalComponent>);
  private toastService = inject(ToastService);
  private mensajesContactoService = inject(MensajesContactoService);
  private zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  // La API solo exige reCAPTCHA a quien escribe sin sesión iniciada.
  readonly requiereCaptcha = !inject(TokenService).isTokenValid();
  captchaToken: string | null = null;
  captchaError = false;
  private captchaWidgetId: number | null = null;

  contactForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    email: ['', [Validators.required, emailValidator(), Validators.maxLength(255)]],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]],
  });

  readonly getEmailError = getEmailError;

  loading = false;

  get name() {
    return this.contactForm.get('name');
  }
  get email() {
    return this.contactForm.get('email');
  }
  get message() {
    return this.contactForm.get('message');
  }

  ngAfterViewInit(): void {
    if (this.requiereCaptcha) {
      this.zone.runOutsideAngular(() => this.initCaptcha());
    }
  }

  private initCaptcha(): void {
    cargarScript(SCRIPT_RECAPTCHA).catch(() => undefined);
    const tryRender = () => {
      const container = document.getElementById('hb-recaptcha-contacto');
      if (!container) return;

      if (typeof grecaptcha !== 'undefined' && grecaptcha.render) {
        const limpiar = () =>
          this.zone.run(() => {
            this.captchaToken = null;
            this.cdr.markForCheck();
          });
        this.captchaWidgetId = grecaptcha.render(container, {
          sitekey: environment.recaptchaSiteKey,
          theme: 'dark',
          callback: (token: string) =>
            this.zone.run(() => {
              this.captchaToken = token;
              this.captchaError = false;
              this.cdr.markForCheck();
            }),
          'expired-callback': limpiar,
          'error-callback': limpiar,
        });
      } else {
        setTimeout(tryRender, 300);
      }
    };
    setTimeout(tryRender, 100);
  }

  private reiniciarCaptcha(): void {
    if (this.captchaWidgetId !== null && typeof grecaptcha !== 'undefined') {
      grecaptcha.reset(this.captchaWidgetId);
    }
    this.captchaToken = null;
  }

  onSubmit() {
    // Validar campos individuales con mensajes específicos
    if (this.contactForm.invalid) {
      if (this.name?.invalid) {
        this.toastService.error('Por favor ingresa tu nombre');
      } else if (this.email?.invalid) {
        this.toastService.error(getEmailError(this.email));
      } else if (this.message?.invalid) {
        if (this.message.errors?.['minlength']) {
          this.toastService.error('El mensaje debe tener al menos 10 caracteres');
        } else {
          this.toastService.error('Por favor escribe tu mensaje');
        }
      } else {
        this.toastService.error('Por favor completa todos los campos correctamente');
      }
      this.contactForm.markAllAsTouched();
      return;
    }

    if (this.requiereCaptcha && !this.captchaToken) {
      this.captchaError = true;
      return;
    }

    this.loading = true;
    this.mensajesContactoService
      .crear({
        nombre: (this.contactForm.get('name')?.value as string) ?? '',
        email: (this.contactForm.get('email')?.value as string) ?? '',
        mensaje: (this.contactForm.get('message')?.value as string) ?? '',
        recaptchaToken: this.captchaToken ?? undefined,
      })
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.toastService.success('¡Mensaje enviado! Te responderemos pronto');
          this.contactForm.reset();
          this.dialogRef.close(true);
        },
        error: (err) => {
          // Extraer mensaje específico del backend
          let errorMessage = 'Error al enviar el mensaje';

          if (err.status === 400) {
            errorMessage = err.error?.mensaje || 'Datos del mensaje inválidos';
          } else if (err.status === 429) {
            errorMessage = 'Enviaste varios mensajes seguidos. Intenta de nuevo en unos minutos';
          } else if (err.status === 500) {
            errorMessage = 'Error del servidor. Por favor, intenta más tarde';
          } else if (err.error?.message) {
            errorMessage = err.error.message;
          } else if (err.message) {
            errorMessage = err.message;
          }

          this.toastService.error(errorMessage);
          console.error('Error al enviar mensaje:', err);
          this.contactForm.markAllAsTouched();
          this.reiniciarCaptcha();
        },
      });
  }

  // Cerrar modal (utilizado por el botón X)
  close() {
    this.dialogRef.close();
  }
}
