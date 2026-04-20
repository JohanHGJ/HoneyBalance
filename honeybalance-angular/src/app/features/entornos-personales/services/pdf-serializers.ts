import { PdfSection } from '../models/pdf.model';
import { formatearMoneda, formatearNumero, formatearPorcentaje } from '../utils/format.util';

type Datos = Record<string, unknown>;

function header(entornoNombre: string): PdfSection {
  return {
    type: 'header',
    data: {
      entornoNombre,
      producto: 'HoneyBalance',
      fecha: new Date().toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    },
  };
}

function spacer(height = 4): PdfSection {
  return { type: 'spacer', data: { height } };
}

export function serializePresupuesto(datos: Datos): PdfSection[] {
  const ingresoTotal = (datos['ingresoTotal'] as number) || 0;
  const sobrante = (datos['sobrante'] as number) || 0;
  const necesidades = datos['necesidades'] as Datos | undefined;
  const deseos = datos['deseos'] as Datos | undefined;
  const ahorro = datos['ahorro'] as Datos | undefined;

  const sections: PdfSection[] = [
    header('Presupuesto 50/30/20'),
    {
      type: 'kpi-row',
      data: {
        items: [{ label: 'Ingreso total', value: formatearMoneda(ingresoTotal), highlight: true }],
      },
    },
    {
      type: 'summary-box',
      data: {
        label: 'Sobrante del presupuesto',
        value: formatearMoneda(sobrante),
        variant: sobrante >= 0 ? 'positive' : 'negative',
        description:
          sobrante >= 0 ? 'Tu presupuesto esta balanceado' : 'Tus gastos superan tu ingreso',
      },
    },
    spacer(),
  ];

  const secciones = [
    { nombre: 'Necesidades (50%)', data: necesidades },
    { nombre: 'Deseos (30%)', data: deseos },
    { nombre: 'Ahorro (20%)', data: ahorro },
  ];

  for (const seccion of secciones) {
    if (!seccion.data) continue;
    const subcats = (seccion.data['subcategorias'] as { nombre: string; monto: number }[]) || [];
    const total = (seccion.data['total'] as number) || 0;
    const limite = (seccion.data['limite'] as number) || 0;

    sections.push({ type: 'divider', data: { label: seccion.nombre } });

    sections.push({
      type: 'kpi-row',
      data: {
        items: [
          { label: seccion.nombre, value: formatearMoneda(total), highlight: true },
          { label: 'Limite', value: formatearMoneda(limite) },
          { label: 'Disponible', value: formatearMoneda(limite - total) },
        ],
      },
    });

    if (subcats.length > 0) {
      sections.push({
        type: 'table',
        data: {
          headers: ['Categoria', 'Monto'],
          rows: subcats.filter((s) => s.monto > 0).map((s) => [s.nombre, formatearMoneda(s.monto)]),
          columnWidths: [3, 1],
        },
      });
    }

    sections.push(spacer(2));
  }

  return sections;
}

export function serializeAhorroMeta(datos: Datos): PdfSection[] {
  const nombreMeta = (datos['nombreMeta'] as string) || 'Meta de ahorro';
  const montoMeta = (datos['montoMeta'] as number) || 0;
  const ahorroAcumulado = (datos['ahorroAcumulado'] as number) || 0;
  const plazoMeses = (datos['plazoMeses'] as number) || 0;
  const tasaRendimiento = (datos['tasaRendimiento'] as number) || 0;
  const aporteExtra = (datos['aporteExtra'] as number) || 0;
  const aporteMensual = (datos['aporteMensual'] as number) || 0;
  const totalFinal = (datos['totalFinalProyectado'] as number) || 0;
  const interesGanado = (datos['interesGanado'] as number) || 0;

  const progreso = montoMeta > 0 ? (ahorroAcumulado / montoMeta) * 100 : 0;

  return [
    header('Calculadora de Ahorro'),
    {
      type: 'text-block',
      data: { text: `Meta: ${nombreMeta}`, style: 'subtitle' },
    },
    spacer(2),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Meta', value: formatearMoneda(montoMeta), highlight: true },
          { label: 'Acumulado', value: formatearMoneda(ahorroAcumulado) },
          { label: 'Plazo', value: `${plazoMeses} meses` },
        ],
      },
    },
    {
      type: 'progress-bar',
      data: {
        label: 'Progreso hacia la meta',
        progress: progreso,
        leftLabel: formatearMoneda(ahorroAcumulado),
        rightLabel: formatearMoneda(montoMeta),
      },
    },
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Aporte mensual', value: formatearMoneda(aporteMensual), highlight: true },
          { label: 'Aporte extra', value: formatearMoneda(aporteExtra) },
          { label: 'Tasa', value: formatearPorcentaje(tasaRendimiento) },
        ],
      },
    },
    spacer(),
    {
      type: 'summary-box',
      data: {
        label: 'Total proyectado al final del plazo',
        value: formatearMoneda(totalFinal),
        variant: totalFinal >= montoMeta ? 'positive' : 'info',
        description: `Interes ganado: ${formatearMoneda(interesGanado)}`,
      },
    },
    spacer(),
  ];
}

export function serializeDeudas(datos: Datos): PdfSection[] {
  const deudas =
    (datos['deudas'] as {
      nombre: string;
      saldo: number;
      tasaMensual?: number;
      tasaAnual?: number;
      pagoMinimo: number;
    }[]) || [];
  const pagoExtra = (datos['pagoExtra'] as number) || 0;
  const totalDisponible = (datos['totalDisponible'] as number) || 0;
  const avalancha = datos['avalancha'] as
    | { meses: number; totalIntereses: number; totalPagado: number }
    | undefined;
  const bolaNieve = datos['bolaNieve'] as
    | { meses: number; totalIntereses: number; totalPagado: number }
    | undefined;

  const totalDeuda = deudas.reduce((sum, d) => sum + d.saldo, 0);

  const sections: PdfSection[] = [
    header('Eliminador de Deudas'),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Deuda total', value: formatearMoneda(totalDeuda), highlight: true },
          { label: 'Pago extra', value: formatearMoneda(pagoExtra) },
          { label: 'Total disponible', value: formatearMoneda(totalDisponible) },
        ],
      },
    },
    spacer(),
    {
      type: 'table',
      data: {
        title: 'Deudas',
        headers: ['Nombre', 'Saldo', 'Pago minimo'],
        rows: deudas.map((d) => [
          d.nombre,
          formatearMoneda(d.saldo),
          formatearMoneda(d.pagoMinimo),
        ]),
        columnWidths: [2, 1, 1],
      },
    },
    spacer(),
  ];

  if (avalancha && bolaNieve) {
    const mejorAvalancha = avalancha.totalIntereses <= bolaNieve.totalIntereses;

    sections.push({ type: 'divider', data: { label: 'Comparacion de estrategias' } });
    sections.push({
      type: 'two-column-kpi',
      data: {
        left: {
          title: 'Avalancha',
          accentColor: 'red',
          badge: mejorAvalancha ? 'Recomendado' : undefined,
          items: [
            { label: 'Meses', value: `${avalancha.meses}` },
            { label: 'Total intereses', value: formatearMoneda(avalancha.totalIntereses) },
            { label: 'Total pagado', value: formatearMoneda(avalancha.totalPagado) },
          ],
        },
        right: {
          title: 'Bola de nieve',
          accentColor: 'blue',
          badge: !mejorAvalancha ? 'Recomendado' : undefined,
          items: [
            { label: 'Meses', value: `${bolaNieve.meses}` },
            { label: 'Total intereses', value: formatearMoneda(bolaNieve.totalIntereses) },
            { label: 'Total pagado', value: formatearMoneda(bolaNieve.totalPagado) },
          ],
        },
      },
    });
  }

  return sections;
}

export function serializeGastos(datos: Datos): PdfSection[] {
  const presetsActivos =
    (datos['presetsActivos'] as {
      nombre: string;
      montoActual: number;
      frecuenciaActual: number;
    }[]) || [];
  const gastosCustom =
    (datos['gastosCustom'] as { nombre: string; monto: number; frecuencia: number }[]) || [];
  const totalMensual = (datos['totalMensual'] as number) || 0;
  const totalAnual = (datos['totalAnual'] as number) || 0;
  const porcentajeIngreso = (datos['porcentajeIngreso'] as number) || 0;
  const costo = datos['costoOportunidad'] as
    | { anos5: number; anos10: number; anos20: number }
    | undefined;

  const sections: PdfSection[] = [
    header('Gastos Hormiga'),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Total mensual', value: formatearMoneda(totalMensual), highlight: true },
          { label: 'Total anual', value: formatearMoneda(totalAnual) },
          { label: '% del ingreso', value: formatearPorcentaje(porcentajeIngreso) },
        ],
      },
    },
    spacer(),
  ];

  const todosGastos = [
    ...presetsActivos.map((p) => [
      p.nombre,
      formatearMoneda(p.montoActual),
      `${p.frecuenciaActual}x/sem`,
    ]),
    ...gastosCustom.map((g) => [g.nombre, formatearMoneda(g.monto), `${g.frecuencia}x/sem`]),
  ];

  if (todosGastos.length > 0) {
    sections.push({
      type: 'table',
      data: {
        title: 'Gastos identificados',
        headers: ['Gasto', 'Monto', 'Frecuencia'],
        rows: todosGastos,
        columnWidths: [2, 1, 1],
      },
    });
    sections.push(spacer());
  }

  if (costo) {
    sections.push({
      type: 'summary-box',
      data: {
        label: 'Costo de oportunidad a 20 anos',
        value: formatearMoneda(costo.anos20),
        variant: 'negative',
        description: 'Lo que perderas si no eliminas estos gastos',
      },
    });
    sections.push(spacer(2));
    sections.push({
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Costo a 5 anos', value: formatearMoneda(costo.anos5) },
          { label: 'Costo a 10 anos', value: formatearMoneda(costo.anos10) },
          { label: 'Costo a 20 anos', value: formatearMoneda(costo.anos20), highlight: true },
        ],
      },
    });
  }

  return sections;
}

export function serializeFondo(datos: Datos): PdfSection[] {
  const gastoMensual = (datos['gastoMensual'] as number) || 0;
  const mesesRecomendados = (datos['mesesRecomendados'] as number) || 0;
  const fondoIdeal = (datos['fondoIdeal'] as number) || 0;
  const ahorroActual = (datos['ahorroActual'] as number) || 0;
  const aporteMensual = (datos['aporteMensual'] as number) || 0;
  const tasaRendimiento = (datos['tasaRendimiento'] as number) || 0;
  const progreso = (datos['progreso'] as number) || 0;
  const situacion = (datos['situacionLaboral'] as string) || '-';
  const estabilidad = (datos['estabilidad'] as string) || '-';
  const dependientes = (datos['dependientes'] as number) || 0;

  return [
    header('Fondo de Emergencia'),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Fondo ideal', value: formatearMoneda(fondoIdeal), highlight: true },
          { label: 'Ahorro actual', value: formatearMoneda(ahorroActual) },
        ],
      },
    },
    {
      type: 'progress-bar',
      data: {
        label: 'Progreso del fondo',
        progress: progreso,
        leftLabel: formatearMoneda(ahorroActual),
        rightLabel: formatearMoneda(fondoIdeal),
      },
    },
    spacer(),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Gasto mensual', value: formatearMoneda(gastoMensual) },
          { label: 'Aporte mensual', value: formatearMoneda(aporteMensual) },
          { label: 'Tasa', value: formatearPorcentaje(tasaRendimiento) },
        ],
      },
    },
    spacer(),
    {
      type: 'table',
      data: {
        title: 'Perfil de riesgo',
        headers: ['Parametro', 'Valor'],
        rows: [
          ['Meses recomendados', `${mesesRecomendados}`],
          ['Situacion laboral', situacion],
          ['Estabilidad de ingresos', estabilidad],
          ['Dependientes', `${dependientes}`],
        ],
        columnWidths: [2, 1],
      },
    },
  ];
}

export function serializeSuscripciones(datos: Datos): PdfSection[] {
  const suscripciones =
    (datos['suscripciones'] as {
      nombre: string;
      monto: number;
      frecuencia: string;
      categoria: string;
    }[]) || [];
  const totalMensual = (datos['totalMensual'] as number) || 0;
  const totalAnual = (datos['totalAnual'] as number) || 0;
  const porcentajeIngreso = (datos['porcentajeIngreso'] as number) || 0;
  const cantidadActivas = (datos['cantidadActivas'] as number) || 0;

  const sections: PdfSection[] = [
    header('Control de Suscripciones'),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Gasto mensual', value: formatearMoneda(totalMensual), highlight: true },
          { label: '% del ingreso', value: formatearPorcentaje(porcentajeIngreso) },
        ],
      },
    },
    {
      type: 'summary-box',
      data: {
        label: `${cantidadActivas} suscripciones consumen al ano`,
        value: formatearMoneda(totalAnual),
        variant: porcentajeIngreso > 15 ? 'negative' : 'neutral',
      },
    },
    spacer(),
  ];

  if (suscripciones.length > 0) {
    sections.push({
      type: 'table',
      data: {
        title: `${cantidadActivas} suscripciones activas`,
        headers: ['Nombre', 'Monto', 'Frecuencia', 'Categoria'],
        rows: suscripciones.map((s) => [
          s.nombre,
          formatearMoneda(s.monto),
          s.frecuencia === 'anual' ? 'Anual' : 'Mensual',
          s.categoria || '-',
        ]),
        columnWidths: [2, 1, 1, 1],
      },
    });
  }

  return sections;
}

export interface SettingsPdfData {
  nombreUsuario: string;
  correo: string;
  moneda: string;
  idioma: string;
  tema: string;
  backendDisponible: boolean;
  sincronizado: boolean;
  notificacionesActivas: number;
  totalNotificaciones: number;
  tieneAvatar: boolean;
  fechaExportacion: string;
}

export function serializeSettingsData(datos: SettingsPdfData): PdfSection[] {
  return [
    header('Configuración y privacidad'),
    {
      type: 'text-block',
      data: {
        text: `Resumen de datos de ${datos.nombreUsuario}`,
        style: 'subtitle',
      },
    },
    spacer(2),
    {
      type: 'kpi-row',
      data: {
        items: [
          { label: 'Moneda', value: datos.moneda, highlight: true },
          { label: 'Idioma', value: datos.idioma.toUpperCase() },
          { label: 'Tema', value: datos.tema },
        ],
      },
    },
    {
      type: 'kpi-row',
      data: {
        items: [
          {
            label: 'Estado de conexión',
            value: datos.backendDisponible ? 'Disponible' : 'Sin conexión',
            highlight: !datos.backendDisponible,
          },
          {
            label: 'Sincronización',
            value: datos.sincronizado ? 'Al día' : 'Pendiente',
            highlight: !datos.sincronizado,
          },
          { label: 'Avatar', value: datos.tieneAvatar ? 'Configurado' : 'No configurado' },
        ],
      },
    },
    {
      type: 'summary-box',
      data: {
        label: 'Notificaciones activas',
        value: `${formatearNumero(datos.notificacionesActivas)}/${formatearNumero(datos.totalNotificaciones)}`,
        variant: datos.notificacionesActivas > 0 ? 'info' : 'neutral',
        description: `Exportado el ${new Date(datos.fechaExportacion).toLocaleString('es-CO')}`,
      },
    },
    spacer(2),
    {
      type: 'table',
      data: {
        title: 'Datos de perfil',
        headers: ['Campo', 'Valor'],
        rows: [
          ['Nombre', datos.nombreUsuario || 'Usuario HoneyBalance'],
          ['Correo', datos.correo || '-'],
        ],
        columnWidths: [1, 2],
      },
    },
  ];
}

const SERIALIZERS: Record<string, (datos: Datos) => PdfSection[]> = {
  presupuesto: serializePresupuesto,
  'ahorro-meta': serializeAhorroMeta,
  deudas: serializeDeudas,
  'gastos-hormiga': serializeGastos,
  'fondo-emergencia': serializeFondo,
  suscripciones: serializeSuscripciones,
};

export function serializeDatos(clave: string, datos: Datos): PdfSection[] {
  const serializer = SERIALIZERS[clave];
  return serializer ? serializer(datos) : [];
}
