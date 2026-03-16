import { Injectable, signal, effect } from '@angular/core';

export interface Transaccion {
  id: number;
  fecha: string;
  descripcion: string;
  monto: number;
  categoria: string;
}

export interface Cuenta {
  id: number;
  nombre: string;
  saldo: number;
  color: string;
  tipo: string;
}

const LS_TX = 'honeybalance_transacciones_personal';

@Injectable({ providedIn: 'root' })
export class DashboardPersonalService {
  private readonly cuentas: Cuenta[] = [];

  /** Signal reactivo compartido de transacciones — fuente de verdad única */
  readonly transacciones = signal<Transaccion[]>(this.loadTransacciones());

  constructor() {
    // Persistir automáticamente en localStorage cuando cambia el signal
    effect(() => {
      localStorage.setItem(LS_TX, JSON.stringify(this.transacciones()));
    });
  }

  private loadTransacciones(): Transaccion[] {
    try {
      const raw = localStorage.getItem(LS_TX);
      if (raw) return JSON.parse(raw) as Transaccion[];
    } catch {
      /* datos corruptos — iniciar vacío */
    }
    return [];
  }

  getCuentas(): Cuenta[] {
    return this.cuentas;
  }

  calcularPatrimonioNeto(): number {
    return this.cuentas.reduce((sum, c) => sum + c.saldo, 0);
  }
}
