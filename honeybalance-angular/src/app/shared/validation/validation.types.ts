/**
 * Contratos para validaciones avanzadas.
 * Otro integrante puede implementar directivas/pipes/servicios usando estos tipos.
 */
export type ValidationMessageMap = Record<string, string | ((error: any) => string)>;

export interface ControlValidationConfig {
  messages?: ValidationMessageMap;
  showOn?: 'touched' | 'dirty' | 'submit' | 'always';
}

export interface FormValidationOptions {
  control?: ControlValidationConfig;
  formMessages?: ValidationMessageMap;
}
