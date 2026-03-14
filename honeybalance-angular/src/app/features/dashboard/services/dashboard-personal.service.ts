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

export interface PerfilPersonal {
  nombre: string;
  iniciales: string;
  ocupacion: string;
  ciudad: string;
}

const LS_TX = 'honeybalance_transacciones_personal';

@Injectable({ providedIn: 'root' })
export class DashboardPersonalService {

  private readonly perfil: PerfilPersonal = {
    nombre:    'Carlos Méndez',
    iniciales: 'CM',
    ocupacion: 'Diseñador Freelance',
    ciudad:    'Ciudad de México',
  };

  private readonly transaccionesMock: Transaccion[] = [
    { id: 1,  fecha: '2026-02-22', descripcion: 'Super Walmart',        monto: -820,   categoria: 'Alimentación' },
    { id: 2,  fecha: '2026-02-21', descripcion: 'Nómina Empresa XYZ',   monto: 18500,  categoria: 'Nómina' },
    { id: 3,  fecha: '2026-02-20', descripcion: 'Gasolina Shell',        monto: -680,   categoria: 'Transporte' },
    { id: 4,  fecha: '2026-02-19', descripcion: 'Netflix + Spotify',     monto: -220,   categoria: 'Suscripciones' },
    { id: 5,  fecha: '2026-02-18', descripcion: 'Farmacia del Ahorro',   monto: -220,   categoria: 'Salud' },
    { id: 6,  fecha: '2026-02-17', descripcion: 'Cine con amigos',       monto: -380,   categoria: 'Entretenimiento' },
    { id: 7,  fecha: '2026-02-16', descripcion: 'Transferencia ahorro',  monto: -1500,  categoria: 'Ahorro' },
    { id: 8,  fecha: '2026-02-15', descripcion: 'Ingreso freelance',     monto: 5200,   categoria: 'Freelance' },
    { id: 9,  fecha: '2026-02-14', descripcion: 'Comida La Especial',    monto: -340,   categoria: 'Alimentación' },
    { id: 10, fecha: '2026-02-13', descripcion: 'Uber / DiDi',           monto: -180,   categoria: 'Transporte' },
    { id: 11, fecha: '2026-02-12', descripcion: 'Ropa Zara',             monto: -390,   categoria: 'Ropa' },
    { id: 12, fecha: '2026-02-11', descripcion: 'Renta febrero',         monto: -7500,  categoria: 'Casa / Renta' },
    { id: 13, fecha: '2026-02-10', descripcion: 'Udemy cursos',          monto: -500,   categoria: 'Educación' },
    { id: 14, fecha: '2026-02-09', descripcion: 'Despensa Costco',       monto: -1240,  categoria: 'Alimentación' },
    { id: 15, fecha: '2026-02-08', descripcion: 'Pago mínimo tarjeta',   monto: -3000,  categoria: 'Deudas' },
  ];

  private readonly cuentas: Cuenta[] = [
    { id: 1, nombre: 'BBVA Débito',        saldo: 45000, color: '#004FFF', tipo: 'Débito' },
    { id: 2, nombre: 'HSBC Cuenta Mix',    saldo: 27500, color: '#EE0000', tipo: 'Débito' },
    { id: 3, nombre: 'Efectivo',           saldo: 5000,  color: '#10B981', tipo: 'Efectivo' },
    { id: 4, nombre: 'Kuspit Inversiones', saldo: 17000, color: '#8B5CF6', tipo: 'Inversión' },
  ];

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
    } catch { /* datos corruptos — usar mock */ }
    return [...this.transaccionesMock];
  }

  getPerfil(): PerfilPersonal { return this.perfil; }

  getCuentas(): Cuenta[] { return this.cuentas; }

  calcularPatrimonioNeto(): number {
    return this.cuentas.reduce((sum, c) => sum + c.saldo, 0);
  }
}
