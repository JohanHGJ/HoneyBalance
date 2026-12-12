import { AbstractControl, ValidationErrors } from '@angular/forms';

export const FECHA_MIN = '2000-01-01';
export const FECHA_MAX = '2100-12-31';
export const MONTO_MAX = 999_999_999.99;

/** Vacío es válido: la obligatoriedad la decide Validators.required. */
export function fechaEnRango(control: AbstractControl): ValidationErrors | null {
  const valor = control.value as string | null;
  if (!valor) return null;
  const fecha = valor.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha >= FECHA_MIN && fecha <= FECHA_MAX ? null : { fechaFueraDeRango: true };
}
