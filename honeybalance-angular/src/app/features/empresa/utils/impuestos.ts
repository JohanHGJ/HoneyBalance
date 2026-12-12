import { ClaseIva, DatosTributarios, TIPOS_DOCUMENTO, Tercero } from '../models/empresa.models';

/** Estado del bloque "Impuestos" de los formularios de ingresos, gastos y facturas. */
export interface ImpuestosForm {
  abierto: boolean;
  terceroId: string;
  base: number | null;
  claseIva: ClaseIva;
  tarifaIva: number;
  conceptoRetencion: string;
  aplicaReteIva: boolean;
  tarifaReteIcaPorMil: number | null;
}

export const IMPUESTOS_VACIO: ImpuestosForm = {
  abierto: false, terceroId: '', base: null, claseIva: 'no_aplica', tarifaIva: 0,
  conceptoRetencion: '', aplicaReteIva: false, tarifaReteIcaPorMil: null,
};

/**
 * El servidor devuelve `base` y `claseIva: 'no_aplica'` también en los registros sin impuestos,
 * así que la base sola no dice nada: cuenta que haya IVA o alguna retención configurada.
 */
export function usaImpuestos(m: DatosTributarios): boolean {
  return (m.claseIva ?? 'no_aplica') !== 'no_aplica' || !!m.conceptoRetencion || !!m.aplicaReteIva || m.tarifaReteIcaPorMil != null;
}

export function tieneImpuestos(m: DatosTributarios): boolean {
  return !!m.terceroId || usaImpuestos(m);
}

/**
 * Campos que el formulario pasa al store. Todas las claves van siempre, con `undefined` en lo que no
 * aplica, para que al editar reemplacen los valores que traía el registro.
 */
export function camposTributarios(f: ImpuestosForm): DatosTributarios {
  const conBase = f.abierto && f.base != null;
  return {
    terceroId: f.abierto && f.terceroId ? f.terceroId : undefined,
    base: conBase ? f.base! : undefined,
    claseIva: conBase ? f.claseIva : undefined,
    tarifaIva: conBase && f.claseIva === 'gravado' ? f.tarifaIva : undefined,
    conceptoRetencion: conBase && f.conceptoRetencion ? f.conceptoRetencion : undefined,
    aplicaReteIva: conBase ? f.aplicaReteIva : undefined,
    tarifaReteIcaPorMil: conBase && f.tarifaReteIcaPorMil != null ? f.tarifaReteIcaPorMil : undefined,
  };
}

export function formularioDe(m: DatosTributarios): ImpuestosForm {
  if (!tieneImpuestos(m)) return { ...IMPUESTOS_VACIO };
  return {
    abierto: true,
    terceroId: m.terceroId ?? '',
    base: usaImpuestos(m) ? m.base ?? null : null,
    claseIva: m.claseIva ?? 'no_aplica',
    tarifaIva: m.tarifaIva ?? 0,
    conceptoRetencion: m.conceptoRetencion ?? '',
    aplicaReteIva: !!m.aplicaReteIva,
    tarifaReteIcaPorMil: m.tarifaReteIcaPorMil ?? null,
  };
}

export function totalRetenciones(m: DatosTributarios): number {
  return (m.reteFuente ?? 0) + (m.reteIva ?? 0) + (m.reteIca ?? 0);
}

export function documentoDe(t: Pick<Tercero, 'tipoDocumento' | 'numeroDocumento' | 'digitoVerificacion'>): string {
  const sigla = TIPOS_DOCUMENTO.find(d => d.codigo === t.tipoDocumento)?.sigla ?? t.tipoDocumento;
  const dv = t.digitoVerificacion != null ? `-${t.digitoVerificacion}` : '';
  return `${sigla} ${t.numeroDocumento}${dv}`;
}
