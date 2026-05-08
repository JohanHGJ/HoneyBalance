export interface RecordItem {
  id: number;
  name: string;
  subtitle: string;
  type: 'income' | 'expense';
  amount: string;
  details: Record<string, string>;
}

export interface TemplateData {
  id: string;
  name: string;
  iconName: string;
  color: string;
  description: string;
  records: RecordItem[];
  balanceData: {
    totalIncome: string;
    totalExpense: string;
    netBalance: string;
    chartBars: number[];
    labels: string[];
  };
}

export const TEMPLATES: TemplateData[] = [
  {
    id: 'nomina',
    name: 'Nómina de Empleados',
    iconName: 'users',
    color: '#f6c667',
    description: 'Gestión de pagos, deducciones y bonificaciones del personal.',
    records: [
      {
        id: 1,
        name: 'Salario Mensual - Juan Pérez',
        subtitle: 'Gerente de Proyectos',
        type: 'income',
        amount: '$4.500.000',
        details: {
          Empleado: 'Juan Pérez',
          Cargo: 'Gerente de Proyectos',
          'Salario Base': '$3.800.000',
          Bonificaciones: '$700.000',
          Deducciones: '$0',
          Total: '$4.500.000',
          Periodo: 'Enero 2026',
          'Método de Pago': 'Transferencia Bancaria',
        },
      },
      {
        id: 2,
        name: 'Bonificación Trimestral - María García',
        subtitle: 'Diseñadora UX Senior',
        type: 'income',
        amount: '$1.200.000',
        details: {
          Empleado: 'María García',
          Cargo: 'Diseñadora UX Senior',
          'Salario Base': '$3.200.000',
          Bonificación: '$1.200.000',
          Deducciones: '$0',
          Total: '$1.200.000',
          Periodo: 'Q1 2026',
          'Método de Pago': 'Transferencia Bancaria',
        },
      },
      {
        id: 3,
        name: 'Deducción Salud - Carlos López',
        subtitle: 'Desarrollador Full Stack',
        type: 'expense',
        amount: '-$280.000',
        details: {
          Empleado: 'Carlos López',
          Cargo: 'Desarrollador Full Stack',
          'Salario Base': '$4.000.000',
          'Deducción EPS': '$280.000',
          Tipo: 'Obligatoria',
          'Total Deducción': '-$280.000',
          Periodo: 'Enero 2026',
          Método: 'Descuento Nómina',
        },
      },
      {
        id: 4,
        name: 'Horas Extra - Ana Martínez',
        subtitle: 'Analista de Datos',
        type: 'expense',
        amount: '-$450.000',
        details: {
          Empleado: 'Ana Martínez',
          Cargo: 'Analista de Datos',
          'Horas Registradas': '25 horas',
          'Tarifa Hora Extra': '$18.000',
          Total: '-$450.000',
          Tipo: 'Ajuste de nómina',
          Periodo: 'Enero 2026',
          Método: 'Descuento Nómina',
        },
      },
    ],
    balanceData: {
      totalIncome: '$5.700.000',
      totalExpense: '-$730.000',
      netBalance: '$4.970.000',
      chartBars: [65, 45, 78, 72, 50, 75, 58],
      labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    },
  },
  {
    id: 'inventario',
    name: 'Control de Inventario',
    iconName: 'package',
    color: '#3b82f6',
    description: 'Seguimiento de stock, proveedores y movimientos de mercancía.',
    records: [
      {
        id: 5,
        name: 'Recepción - Café Premium Colombiano',
        subtitle: 'Proveedor: Café del Valle',
        type: 'income',
        amount: '+50 Kg',
        details: {
          Producto: 'Café Premium Colombiano',
          Proveedor: 'Café del Valle',
          Cantidad: '50 Kg',
          'Precio Unitario': '$45.000/Kg',
          Subtotal: '$2.250.000',
          Bodega: 'Principal',
          Lote: '#CAF-2026-001',
          'Fecha Recepción': '20/01/2026',
        },
      },
      {
        id: 6,
        name: 'Venta - Granos Especiales x20',
        subtitle: 'Cliente: Café Artesanal SAS',
        type: 'income',
        amount: '+$900.000',
        details: {
          Producto: 'Granos Especiales',
          Cliente: 'Café Artesanal SAS',
          Cantidad: '20 unidades',
          'Precio Unitario': '$45.000',
          Subtotal: '$900.000',
          Bodega: 'Principal',
          Factura: 'FAC-2026-089',
          'Fecha Despacho': '19/01/2026',
        },
      },
      {
        id: 7,
        name: 'Merma - Leche Vencida Lote #12',
        subtitle: 'Pérdida por vencimiento',
        type: 'expense',
        amount: '-24 L',
        details: {
          Producto: 'Leche Entera',
          Motivo: 'Vencimiento',
          'Cantidad Perdida': '24 L',
          'Costo Unitario': '$3.500/L',
          'Pérdida Total': '$84.000',
          Bodega: 'Refrigerados',
          Lote: '#LEC-2025-012',
          'Fecha Registro': '18/01/2026',
        },
      },
      {
        id: 8,
        name: 'Devolución - Azúcar Defectuosa',
        subtitle: 'Proveedor: Dulces del Sur',
        type: 'expense',
        amount: '-$180.000',
        details: {
          Producto: 'Azúcar Refinada',
          Proveedor: 'Dulces del Sur',
          Cantidad: '30 Kg',
          'Precio Unitario': '$6.000/Kg',
          Subtotal: '$180.000',
          Motivo: 'Defecto de calidad',
          'Nota Crédito': 'NC-2026-003',
          'Fecha Devolución': '17/01/2026',
        },
      },
    ],
    balanceData: {
      totalIncome: '$3.150.000',
      totalExpense: '-$276.000',
      netBalance: '$2.874.000',
      chartBars: [48, 70, 55, 82, 40, 65, 50],
      labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    },
  },
  {
    id: 'facturacion',
    name: 'Facturación de Clientes',
    iconName: 'file-text',
    color: '#22c55e',
    description: 'Control de cobros, facturas pendientes y gestión de pagos.',
    records: [
      {
        id: 9,
        name: 'Factura #2026-045 - TechCorp SAS',
        subtitle: 'Desarrollo Web - Fase 1',
        type: 'income',
        amount: '$8.500.000',
        details: {
          Cliente: 'TechCorp SAS',
          NIT: '900.123.456-7',
          Concepto: 'Desarrollo Web - Fase 1',
          Subtotal: '$7.142.857',
          'IVA (19%)': '$1.357.143',
          Total: '$8.500.000',
          Vencimiento: '15/02/2026',
          Estado: 'Pendiente',
        },
      },
      {
        id: 10,
        name: 'Factura #2026-046 - Innova Digital',
        subtitle: 'Consultoría UX/UI',
        type: 'income',
        amount: '$3.200.000',
        details: {
          Cliente: 'Innova Digital',
          NIT: '900.987.654-3',
          Concepto: 'Consultoría UX/UI',
          Subtotal: '$2.689.076',
          'IVA (19%)': '$510.924',
          Total: '$3.200.000',
          Vencimiento: '20/02/2026',
          Estado: 'Pagada',
        },
      },
      {
        id: 11,
        name: 'Nota Crédito #NC-012 - DataSoft',
        subtitle: 'Ajuste por servicio no prestado',
        type: 'expense',
        amount: '-$1.500.000',
        details: {
          Cliente: 'DataSoft',
          NIT: '800.456.789-1',
          Concepto: 'Ajuste servicio no prestado',
          Subtotal: '$1.260.504',
          'IVA (19%)': '$239.496',
          Total: '-$1.500.000',
          'Factura Original': '#2026-038',
          Estado: 'Aplicada',
        },
      },
      {
        id: 12,
        name: 'Retención - Factura #2026-040',
        subtitle: 'ReteFuente aplicada por cliente',
        type: 'expense',
        amount: '-$425.000',
        details: {
          Cliente: 'GlobalTech',
          NIT: '800.111.222-3',
          Concepto: 'ReteFuente',
          Base: '$5.000.000',
          Tarifa: '8.5%',
          'Total Retención': '-$425.000',
          'Factura Ref': '#2026-040',
          Estado: 'Aplicada',
        },
      },
    ],
    balanceData: {
      totalIncome: '$11.700.000',
      totalExpense: '-$1.925.000',
      netBalance: '$9.775.000',
      chartBars: [72, 58, 85, 60, 45, 70, 55],
      labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    },
  },
];
