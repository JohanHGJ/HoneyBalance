import { interpretarFrase, MovimientoInterpretado } from '../../transacciones/registro-rapido/interpretar-frase';
import { CategoriaGasto, Tercero } from '../models/empresa.models';

export interface MovimientoEmpresa extends MovimientoInterpretado {
  /** Proveedor o cliente tal como quedó escrito; vacío si la frase no lo trae. */
  tercero: string;
  terceroId: string;
  /** Tarifa cuando la frase dice que lleva IVA: el monto es la base. `null` si no lo menciona o dice que no lleva. */
  tarifaIva: number | null;
  categoriaGasto: CategoriaGasto;
}

const PALABRAS_CATEGORIA: [CategoriaGasto, string[]][] = [
  ['Nómina', ['nomina', 'sueldo', 'salario', 'quincena', 'prima', 'liquidacion', 'seguridad social']],
  ['Renta', ['arriendo', 'alquiler', 'canon', 'bodega', 'local', 'oficina']],
  ['Marketing', ['publicidad', 'pauta', 'anuncio', 'marketing', 'mercadeo', 'volantes', 'ads']],
  ['Tecnología', ['hosting', 'dominio', 'software', 'licencia', 'computador', 'servidor', 'suscripcion', 'impresora']],
  ['Transporte', ['flete', 'envio', 'transporte', 'gasolina', 'peaje', 'taxi', 'mensajeria', 'domicilio', 'parqueadero']],
  ['Impuestos', ['impuesto', 'retencion', 'dian', 'predial', 'industria y comercio', 'camara de comercio', 'ica']],
  ['Servicios', ['luz', 'agua', 'energia', 'gas', 'telefono', 'internet', 'aseo', 'vigilancia', 'contador', 'honorarios', 'mantenimiento', 'servicios']],
  ['Proveedor', ['mercancia', 'insumos', 'materia prima', 'inventario', 'proveedor', 'materiales']],
];

const SIN_IVA = /(?:^|\s)(?:sin|no (?:tiene|lleva|aplica|incluye)) (?:el )?iva(?![\p{L}\d])/u;
// "iva" a secas no cuenta: "pago del IVA a la DIAN" es un impuesto, no un gasto gravado.
const CON_IVA = /(?:^|\s)(?:(?:con|mas|\+|tiene|lleva|incluye|y) (?:el )?iva(?: (?:del? |al )?(\d{1,2}) ?(?:%|por ?ciento)?)?|iva (?:del? |al )?(\d{1,2}) ?(?:%|por ?ciento)?)(?![\p{L}\d])/u;
// ponytail: el tercero desconocido se reconoce por la mayúscula tras un conector; sin mayúscula queda vacío y se llena en el formulario.
const CON_TERCERO = /^(.+)\s+(?:a|al|para|en|de|del|con)\s+(\p{Lu}.*)$/u;
const TARIFAS = [19, 5, 0];

/** Misma longitud que el original: los índices de una búsqueda aquí sirven para cortar el texto con tildes. */
const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function quitar(texto: string, patron: RegExp): [string, RegExpExecArray | null] {
  const hallado = patron.exec(plano(texto));
  if (!hallado) return [texto, null];
  return [`${texto.slice(0, hallado.index)} ${texto.slice(hallado.index + hallado[0].length)}`, hallado];
}

/** Lee una frase de Gastos o Ingresos de Empresa: concepto, monto, fecha, tercero e IVA. El tipo lo fija la pantalla. */
export function interpretarFraseEmpresa(frase: string, hoy: string, tipo: 'gasto' | 'ingreso', terceros: readonly Tercero[] = []): MovimientoEmpresa {
  let texto = frase.normalize('NFC');
  const todo = plano(texto);

  let tarifaIva: number | null = null;
  let hallado: RegExpExecArray | null;
  [texto, hallado] = quitar(texto, SIN_IVA);
  if (!hallado) {
    [texto, hallado] = quitar(texto, CON_IVA);
    if (hallado) {
      const dicha = Number(hallado[1] ?? hallado[2] ?? 19);
      tarifaIva = TARIFAS.includes(dicha) ? dicha : 19;
    }
  }

  let tercero = '';
  let terceroId = '';
  for (const t of [...terceros].sort((a, b) => b.nombre.length - a.nombre.length)) {
    const nombre = plano(t.nombre.normalize('NFC').trim());
    if (nombre.length < 3) continue;
    [texto, hallado] = quitar(texto, new RegExp(`(?<![\\p{L}\\d])(?:(?:a|al|de|del|en|para|con|por) )?${escapar(nombre)}(?![\\p{L}\\d])`, 'u'));
    if (hallado) {
      tercero = t.nombre;
      terceroId = t.id;
      break;
    }
  }

  const leido = interpretarFrase(texto, hoy);
  let nombre = leido.nombre;
  if (!tercero) {
    const partes = CON_TERCERO.exec(nombre);
    if (partes) [, nombre, tercero] = partes;
  }

  const categoriaGasto = PALABRAS_CATEGORIA.find(([, palabras]) => palabras.some((p) => new RegExp(`(?<![\\p{L}\\d])${p}`, 'u').test(todo)))?.[0] ?? 'Otro';
  const etiquetas = [tarifaIva === null ? 'Sin IVA' : `Base + IVA ${tarifaIva} %`];
  if (tercero) etiquetas.unshift(`${tipo === 'gasto' ? 'A' : 'De'}: ${tercero}`);

  return { ...leido, nombre, tipo, categoria: tipo === 'gasto' ? categoriaGasto : '', tercero, terceroId, tarifaIva, categoriaGasto, etiquetas };
}
