import { Injectable } from '@angular/core';

export interface MetaAhorro {
  id: number;
  nombre: string;
  meta: number;
  actual: number;
  color: string;
  fecha: string;
  descripcion: string;
}

export interface Transaccion {
  id: number;
  fecha: string;
  descripcion: string;
  monto: number;
  categoria: string;
}

export interface PerfilPersonal {
  nombre: string;
  iniciales: string;
  ocupacion: string;
  ingresoMensual: number;
  ingresoExtra: number;
  ciudad: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardPersonalService {

  private readonly perfil: PerfilPersonal = {
    nombre: 'Carlos Méndez',
    iniciales: 'CM',
    ocupacion: 'Diseñador Freelance',
    ingresoMensual: 18500,
    ingresoExtra: 5200,
    ciudad: 'Ciudad de México',
  };

  private readonly metas: MetaAhorro[] = [
    { id: 1, nombre: 'Fondo de emergencia', meta: 60000, actual: 45000, color: '#10B981', fecha: 'Jun 2026', descripcion: '6 meses de gastos cubiertos' },
    { id: 2, nombre: 'Vacaciones Europa',   meta: 35000, actual: 12000, color: '#8B5CF6', fecha: 'Dic 2026', descripcion: 'Viaje de 3 semanas por Europa' },
    { id: 3, nombre: 'Nuevo MacBook',       meta: 28000, actual: 9500,  color: '#06B6D4', fecha: 'Abr 2026', descripcion: 'MacBook Pro M4 para trabajo' },
    { id: 4, nombre: 'Enganche depa',       meta: 150000, actual: 28000, color: '#FFD8A9', fecha: 'Dic 2027', descripcion: 'Entrada para departamento propio' },
  ];

  private readonly transacciones: Transaccion[] = [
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

  getPerfil(): PerfilPersonal {
    return this.perfil;
  }

  getMetas(): MetaAhorro[] {
    return this.metas;
  }

  getTransaccionesRecientes(limit: number): Transaccion[] {
    return this.transacciones.slice(0, limit);
  }

  calcularIngresoMes(): number {
    return this.perfil.ingresoMensual + this.perfil.ingresoExtra;
  }

  calcularGastoMes(): number {
    return this.transacciones
      .filter(t => t.monto < 0)
      .reduce((acc, t) => acc + Math.abs(t.monto), 0);
  }

  calcularAhorroMes(): number {
    return this.calcularIngresoMes() - this.calcularGastoMes();
  }

  calcularTasaAhorro(): string {
    const ingreso = this.calcularIngresoMes();
    if (ingreso === 0) return '0.0';
    return ((this.calcularAhorroMes() / ingreso) * 100).toFixed(1);
  }

  calcularPatrimonioNeto(): number {
    return this.metas.reduce((acc, m) => acc + m.actual, 0);
  }

  calcularPctMeta(meta: MetaAhorro): number {
    return Math.round((meta.actual / meta.meta) * 100);
  }
}
