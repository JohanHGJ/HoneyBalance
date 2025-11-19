import { Injectable } from '@angular/core';
import { ToastrService, IndividualConfig } from 'ngx-toastr';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  constructor(private toastr: ToastrService) {}

  /** Configuración base compartida para todas las notificaciones */
  private readonly baseConfig: Partial<IndividualConfig> = {
    progressBar: false,
    positionClass: 'toast-top-right',
    tapToDismiss: true,
    enableHtml: false, // Seguridad: deshabilita HTML en mensajes
  };

  success(message: string, title: string = 'Éxito'): void {
    this.toastr.success(message, title, {
      ...this.baseConfig,
      timeOut: 2800,
      closeButton: false,
    });
  }

  error(message: string, title: string = 'Error'): void {
    this.toastr.error(message, title, {
      ...this.baseConfig,
      timeOut: 3000,
      closeButton: true, // Errores con botón de cierre explícito
    });
  }

  info(message: string, title: string = 'Información'): void {
    this.toastr.info(message, title, {
      ...this.baseConfig,
      timeOut: 2800,
      closeButton: false,
    });
  }

  warning(message: string, title: string = 'Advertencia'): void {
    this.toastr.warning(message, title, {
      ...this.baseConfig,
      timeOut: 2800,
      closeButton: false,
    });
  }
}
