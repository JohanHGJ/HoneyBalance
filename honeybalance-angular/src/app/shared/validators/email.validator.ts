import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

const KNOWN_PROVIDERS = new Set([
  'gmail.com', 'googlemail.com',
  'hotmail.com', 'hotmail.es', 'hotmail.co',
  'outlook.com', 'outlook.es', 'outlook.co',
  'live.com', 'live.es', 'live.co',
  'yahoo.com', 'yahoo.es', 'yahoo.co',
  'icloud.com', 'me.com', 'mac.com',
  'protonmail.com', 'proton.me',
  'msn.com', 'aol.com',
]);

const VALID_TLD_REGEX = /\.[a-zA-Z]{2,6}$/;

export function emailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = (control.value as string)?.trim();

    if (!value) return null;

    if (value.length < 6) {
      return { emailTooShort: true };
    }

    if (!EMAIL_REGEX.test(value)) {
      return { emailInvalid: true };
    }

    const atIndex = value.lastIndexOf('@');
    const localPart = value.substring(0, atIndex);
    const domain = value.substring(atIndex + 1).toLowerCase();

    if (localPart.length < 3) {
      return { emailLocalTooShort: true };
    }

    if (KNOWN_PROVIDERS.has(domain)) {
      return null;
    }

    // Acepta dominios institucionales/corporativos con TLD válido
    if (VALID_TLD_REGEX.test(domain) && domain.includes('.')) {
      return null;
    }

    return { emailDomainInvalid: true };
  };
}

export function getEmailError(control: AbstractControl): string {
  if (!control.errors) return '';
  const e = control.errors;

  if (e['required']) return 'El email es obligatorio';
  if (e['emailTooShort']) return 'El email debe tener al menos 6 caracteres';
  if (e['emailLocalTooShort']) return 'La parte antes del @ debe tener mínimo 3 caracteres';
  if (e['emailDomainInvalid']) return 'Usa un email válido (Gmail, Hotmail, Outlook, institucional, etc.)';
  if (e['emailInvalid'] || e['email']) return 'Ingresa un email con formato válido (usuario@dominio.com)';

  return 'Email inválido';
}
