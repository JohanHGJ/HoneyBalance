import { interpretarFrase, MovimientoInterpretado } from './interpretar-frase';

// Domingo.
const HOY = '2026-12-13';
const AYER = '2026-12-12';

type Esperado = Partial<MovimientoInterpretado>;

const CASOS: [string, Esperado][] = [
  ['almuerzo 25 mil ayer en El Corral', { tipo: 'gasto', monto: 25000, nombre: 'Almuerzo en El Corral', categoria: 'Alimentación', fecha: AYER, dudas: [] }],
  ['taxi 12.000', { tipo: 'gasto', monto: 12000, nombre: 'Taxi', categoria: 'Transporte', fecha: HOY, dudas: [] }],
  ['25 lucas de gasolina', { monto: 25000, nombre: 'Gasolina', categoria: 'Transporte', dudas: [] }],
  ['pagué el arriendo, un millón doscientos', { monto: 1200000, nombre: 'Arriendo', categoria: 'Casa / Renta', dudas: [] }],
  ['arriendo 1,2 millones el 5', { monto: 1200000, nombre: 'Arriendo', categoria: 'Casa / Renta', fecha: '2026-12-05', dudas: [] }],
  ['dos palos del computador', { monto: 2000000, nombre: 'Computador', categoria: '', dudas: [] }],
  ['medio palo en ropa el sábado', { monto: 500000, nombre: 'Ropa', categoria: 'Ropa', fecha: AYER, dudas: [] }],
  ['veinticinco mil pesos mercado en el D1', { monto: 25000, nombre: 'Mercado en el D1', categoria: 'Alimentación', dudas: [] }],
  ['uber 18k anoche', { monto: 18000, nombre: 'Uber', categoria: 'Transporte', fecha: AYER, dudas: [] }],
  ['netflix 26.900', { monto: 26900, nombre: 'Netflix', categoria: 'Suscripciones', dudas: [] }],
  ['me pagaron la quincena 1.800.000', { tipo: 'ingreso', monto: 1800000, nombre: 'Quincena', categoria: 'Nómina', dudas: [] }],
  ['recibí 300 mil de Juan por el diseño', { tipo: 'ingreso', monto: 300000, nombre: 'Juan por el diseño', dudas: [] }],
  ['antier droguería 43.500', { monto: 43500, nombre: 'Droguería', categoria: 'Salud', fecha: '2026-12-11', dudas: [] }],
  ['2 cervezas 18 mil', { monto: 18000, nombre: '2 cervezas', categoria: 'Entretenimiento', dudas: [] }],
  ['almuerzo 25', { monto: 25000, montoAlternativo: 25, nombre: 'Almuerzo', categoria: 'Alimentación', dudas: [] }],
  ['millón y medio matrícula universidad', { monto: 1500000, nombre: 'Matrícula universidad', categoria: 'Educación', dudas: [] }],
  ['parqueadero 4.500 el viernes', { monto: 4500, nombre: 'Parqueadero', categoria: 'Transporte', fecha: '2026-12-11', dudas: [] }],
  ['cine', { monto: null, nombre: 'Cine', categoria: 'Entretenimiento', fecha: HOY, dudas: ['sin-monto'] }],
  ['50 mil', { monto: 50000, nombre: '', categoria: '', dudas: ['sin-nombre'] }],
  ['pago luz 87.340 y agua 45.200', { monto: 87340, nombre: 'Luz y agua 45.200', categoria: 'Casa / Renta', dudas: ['varios-montos'] }],
  ['mercado mañana 80 mil', { monto: 80000, nombre: 'Mercado', categoria: 'Alimentación', fecha: HOY, dudas: ['fecha-futura'] }],
  ['transferencia a mi mamá ciento cincuenta mil', { tipo: 'gasto', monto: 150000, nombre: 'Transferencia a mi mamá', dudas: [] }],
  ['3 palos 200 de la moto', { monto: 3200000, nombre: 'Moto', categoria: 'Transporte', dudas: [] }],
  ['gimnasio 90 barras', { monto: 90000, nombre: 'Gimnasio', categoria: 'Salud', dudas: [] }],
];

// Frases tal como las entrega el dictado: comas intercaladas, "pesos", fechas completas y la categoría dicha en voz alta.
const DICTADAS: [string, Esperado][] = [
  [
    'cómprate la suscripción de Claude, 80,000 pesos, el día 10 de diciembre de 2026, pertenece a la categoría entretenimiento o suscripciones',
    { tipo: 'gasto', monto: 80000, nombre: 'Suscripción de Claude', fecha: '2026-12-10', categoria: 'Suscripciones', dudas: [] },
  ],
  ['pagué el internet de Claro 95,000 pesos el 3 de diciembre categoría casa', { tipo: 'gasto', monto: 95000, nombre: 'Internet de Claro', fecha: '2026-12-03', categoria: 'Casa / Renta', dudas: [] }],
  ['me gasté 45 mil en el cine ayer, categoría entretenimiento', { tipo: 'gasto', monto: 45000, nombre: 'Cine', fecha: AYER, categoria: 'Entretenimiento', dudas: [] }],
  ['compre unos zapatos, 189.900 pesos, ropa', { tipo: 'gasto', monto: 189900, nombre: 'Zapatos', fecha: HOY, categoria: 'Ropa', dudas: [] }],
  ['la mensualidad del gimnasio fueron 90 mil pesos', { tipo: 'gasto', monto: 90000, nombre: 'Mensualidad del gimnasio', categoria: 'Salud', dudas: [] }],
  ['me costó 12.500 el parqueadero el día 2 de diciembre del 2026', { tipo: 'gasto', monto: 12500, nombre: 'Parqueadero', fecha: '2026-12-02', categoria: 'Transporte', dudas: [] }],
  ['recibí el pago de la quincena, un millón ochocientos mil pesos, categoría nómina', { tipo: 'ingreso', monto: 1800000, nombre: 'Quincena', fecha: HOY, categoria: 'Nómina', dudas: [] }],
  ['Spotify 16.900', { tipo: 'gasto', monto: 16900, nombre: 'Spotify', categoria: 'Suscripciones', dudas: [] }],
  // "Servicios" no es una categoría del formulario: la cláusula se quita y la categoría sale por las palabras clave.
  ['pago de la luz 87.340 pesos pertenece a la categoría servicios', { tipo: 'gasto', monto: 87340, nombre: 'Luz', categoria: 'Casa / Renta', dudas: [] }],
  ['Compré la suscripción de Claude. 80 000 pesos. El 10 de diciembre.', { monto: 80000, nombre: 'Suscripción de Claude', fecha: '2026-12-10', categoria: 'Suscripciones', dudas: [] }],
  ['gasté 32.000 en un taxi al aeropuerto, ponlo en transporte', { monto: 32000, nombre: 'Taxi al aeropuerto', categoria: 'Transporte', dudas: [] }],
  ['el mercado del Éxito salió en 235,400 pesos, es de alimentación', { monto: 235400, nombre: 'Mercado del Éxito', categoria: 'Alimentación', dudas: [] }],
  ['membresía de Smart Fit 89.900 en la categoría salud', { monto: 89900, nombre: 'Membresía de Smart Fit', categoria: 'Salud', dudas: [] }],
  ['pagué ChatGPT, 99.000 pesos', { monto: 99000, nombre: 'ChatGPT', categoria: 'Suscripciones', dudas: [] }],
  ['me costó 250 mil la boleta del concierto, de la categoría entretenimientos', { monto: 250000, nombre: 'Boleta del concierto', categoria: 'Entretenimiento', dudas: [] }],
  ['compré un regalo para mi mamá 120.000 pesos categoría regalos', { monto: 120000, nombre: 'Regalo para mi mamá', categoria: '', dudas: [] }],
  ['el arriendo de diciembre, 1.200.000 pesos, el 5 de diciembre de 2026, categoría renta', { monto: 1200000, nombre: 'Arriendo de diciembre', fecha: '2026-12-05', categoria: 'Casa / Renta', dudas: [] }],
  ['pagué la cuota del carro 850 mil el 30 de noviembre del 2026 categoría deuda', { monto: 850000, nombre: 'Cuota del carro', fecha: '2026-11-30', categoria: 'Deudas', dudas: [] }],
  ['almuerzo 25 el día 10 de diciembre de 2026', { monto: 25000, montoAlternativo: 25, nombre: 'Almuerzo', fecha: '2026-12-10', dudas: [] }],
  ['cómprate el plan mensual de Canva 35.000 pesos el 20 de diciembre de 2026', { monto: 35000, nombre: 'Plan mensual de Canva', fecha: HOY, categoria: 'Suscripciones', dudas: ['fecha-futura'] }],
  ['la suscripción de diciembre de 2026 80 mil', { monto: 80000, nombre: 'Suscripción de diciembre de 2026', fecha: HOY, categoria: 'Suscripciones', dudas: [] }],
  ['regalo de cumpleaños 60 mil categoría ropa o entretenimiento', { monto: 60000, nombre: 'Regalo de cumpleaños', categoria: 'Ropa', dudas: [] }],
  ['la torta es de chocolate 40 mil', { monto: 40000, nombre: 'Torta es de chocolate', categoria: '', dudas: [] }],
  ['el taxi me salió en 18 mil pesos anoche', { monto: 18000, nombre: 'Taxi', fecha: AYER, categoria: 'Transporte', dudas: [] }],
];

describe('interpretarFrase', () => {
  for (const [frase, esperado] of DICTADAS) {
    it(`dictada: "${frase}"`, () => {
      const leido = interpretarFrase(frase, HOY);
      expect(leido).toEqual(jasmine.objectContaining(esperado));
      if (!('montoAlternativo' in esperado)) expect(leido.montoAlternativo).toBeUndefined();
    });
  }

  it('la categoría dicha en la frase gana sobre el historial y las palabras clave', () => {
    const historial = [{ nombre: 'Internet de Claro', categoria: 'Suscripciones' }];
    expect(interpretarFrase('internet de Claro 95 mil categoría casa', HOY, historial).categoria).toBe('Casa / Renta');
    expect(interpretarFrase('internet de Claro 95 mil', HOY, historial).categoria).toBe('Suscripciones');
    expect(interpretarFrase('ropa 50 mil', HOY)).toEqual(jasmine.objectContaining({ nombre: 'Ropa', categoria: 'Ropa' }));
  });

  it('reconoce suscripciones y servicios digitales comunes', () => {
    const frases = [
      'suscripción 30 mil', 'suscripciones 30 mil', 'membresía 50 mil', 'plan mensual 40 mil', 'Claude 80 mil', 'ChatGPT 99 mil',
      'Netflix 26.900', 'YouTube Premium 20.900', 'Disney 30 mil', 'HBO 25 mil', 'Max 25 mil', 'Prime 20 mil', 'iCloud 4.900',
      'Google One 8 mil', 'Canva 30 mil', 'Microsoft 365 30 mil', 'Crunchyroll 15 mil', 'Duolingo 30 mil', 'Xbox Game Pass 40 mil',
      'PlayStation Plus 40 mil',
    ];
    for (const frase of frases) expect(interpretarFrase(frase, HOY).categoria).withContext(frase).toBe('Suscripciones');
    expect(interpretarFrase('Microsoft 365 30 mil', HOY)).toEqual(jasmine.objectContaining({ monto: 30000, nombre: 'Microsoft 365' }));
  });

  for (const [frase, esperado] of CASOS) {
    it(`"${frase}"`, () => {
      expect(interpretarFrase(frase, HOY)).toEqual(jasmine.objectContaining(esperado));
    });
  }

  it('no ofrece alternativa cuando el monto es inequívoco', () => {
    for (const frase of ['almuerzo 25.000', 'almuerzo 25 mil', 'almuerzo veinticinco mil', 'almuerzo $ 12,500', 'almuerzo 25000', 'almuerzo 800 pesos']) {
      expect(interpretarFrase(frase, HOY).montoAlternativo).withContext(frase).toBeUndefined();
    }
    expect(interpretarFrase('almuerzo $ 12,500', HOY).monto).toBe(12500);
    expect(interpretarFrase('almuerzo 800 pesos', HOY).monto).toBe(800);
  });

  it('lee montos compuestos y coloquiales', () => {
    const monto = (frase: string) => interpretarFrase(frase, HOY).monto;
    expect(monto('carro 2 millones 500 mil')).toBe(2500000);
    expect(monto('carro un millón doscientos mil')).toBe(1200000);
    expect(monto('viaje 2.5 palos')).toBe(2500000);
    expect(monto('palo y medio del celular')).toBe(1500000);
    expect(monto('celular 2M')).toBe(2000000);
    expect(monto('bus mil quinientos')).toBe(1500);
    expect(monto('zapatos ciento veinte mil')).toBe(120000);
    expect(monto('zapatos treinta y cinco mil COP')).toBe(35000);
    expect(monto('una luca de pan')).toBe(1000);
  });

  it('no confunde artículos ni cantidades con el monto', () => {
    expect(interpretarFrase('un almuerzo y una gaseosa 30 mil', HOY)).toEqual(
      jasmine.objectContaining({ monto: 30000, nombre: 'Almuerzo y una gaseosa' }),
    );
    expect(interpretarFrase('compré un libro', HOY)).toEqual(jasmine.objectContaining({ monto: null, nombre: 'Libro' }));
    expect(interpretarFrase('almuerzo 25 con 3 amigos', HOY)).toEqual(
      jasmine.objectContaining({ monto: 25000, montoAlternativo: 25, nombre: 'Almuerzo con 3 amigos' }),
    );
  });

  it('reconoce ingresos y marca los préstamos como duda', () => {
    for (const frase of ['me consignaron 500 mil', 'me llegó el sueldo 2 millones', 'salario 3 palos', 'nómina 1.900.000', 'vendí la bici 400 mil', 'me transfirieron 80 mil', 'cobré 200 mil', 'ingreso 50 mil']) {
      expect(interpretarFrase(frase, HOY).tipo).withContext(frase).toBe('ingreso');
    }
    expect(interpretarFrase('le presté 50 mil a Juan', HOY)).toEqual(jasmine.objectContaining({ tipo: 'gasto', dudas: ['prestamo'] }));
    expect(interpretarFrase('me prestaron 50 mil', HOY)).toEqual(jasmine.objectContaining({ tipo: 'ingreso', dudas: ['prestamo'] }));
  });

  it('entiende fechas relativas y con día y mes, nunca futuras', () => {
    const fecha = (frase: string, hoy = HOY) => interpretarFrase(frase, hoy).fecha;
    expect(fecha('taxi 12 mil anteayer')).toBe('2026-12-11');
    expect(fecha('taxi 12 mil antes de ayer')).toBe('2026-12-11');
    expect(fecha('taxi 12 mil el domingo')).toBe(HOY);
    expect(fecha('taxi 12 mil el domingo pasado')).toBe('2026-12-06');
    expect(fecha('taxi 12 mil el viernes pasado')).toBe('2026-12-11');
    expect(fecha('taxi 12 mil el lunes')).toBe('2026-12-07');
    expect(fecha('taxi 12 mil el 5 de marzo')).toBe('2026-03-05');
    expect(fecha('taxi 12 mil 5/03')).toBe('2026-03-05');
    expect(fecha('taxi 12 mil el 20')).toBe('2026-11-20');
    expect(fecha('taxi 12 mil el 25 de diciembre')).toBe('2025-12-25');
    expect(fecha('taxi 12 mil el 2', '2027-01-01')).toBe('2026-12-02');
    expect(interpretarFrase('desayuno 8 mil esta mañana', HOY)).toEqual(jasmine.objectContaining({ fecha: HOY, dudas: [], nombre: 'Desayuno' }));
    expect(interpretarFrase('taxi 12 mil el 5 de marzo', HOY).nombre).toBe('Taxi');
  });

  it('toma la categoría del historial antes que la de las palabras clave', () => {
    const historial = [
      { nombre: 'Computador', categoria: 'Educación' },
      { nombre: 'ALMUERZO', categoria: 'Freelance' },
    ];
    expect(interpretarFrase('dos palos del computador', HOY, historial).categoria).toBe('Educación');
    expect(interpretarFrase('almuerzo 25 mil', HOY, historial).categoria).toBe('Freelance');
    expect(interpretarFrase('taxi 12 mil', HOY, historial).categoria).toBe('Transporte');
  });

  it('deja el texto como nombre cuando no reconoce nada más', () => {
    expect(interpretarFrase('cosas varias', HOY)).toEqual({
      nombre: 'Cosas varias', monto: null, tipo: 'gasto', fecha: HOY, categoria: '', dudas: ['sin-monto'],
    });
    expect(interpretarFrase('   ', HOY)).toEqual({ nombre: '', monto: null, tipo: 'gasto', fecha: HOY, categoria: '', dudas: [] });
  });
});
