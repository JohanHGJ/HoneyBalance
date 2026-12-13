import { admiteLectorPrincipal, cajasDe, decodificar, renglonesDe, TrozoLeido } from './lector-ppocr';

describe('lector PP-OCR', () => {
  describe('admiteLectorPrincipal', () => {
    const memoria = (gigas: number | undefined) => Object.defineProperty(navigator, 'deviceMemory', { value: gigas, configurable: true });

    it('lo admite un navegador con SIMD y memoria de sobra, o que no dice cuánta tiene', () => {
      memoria(8);
      expect(admiteLectorPrincipal()).toBeTrue();
      memoria(undefined);
      expect(admiteLectorPrincipal()).toBeTrue();
    });

    it('no lo admite un teléfono de menos de 4 GB ni un navegador sin SIMD', () => {
      memoria(2);
      expect(admiteLectorPrincipal()).toBeFalse();
      memoria(8);
      spyOn(WebAssembly, 'validate').and.returnValue(false);
      expect(admiteLectorPrincipal()).toBeFalse();
    });
  });

  describe('cajasDe', () => {
    const ANCHO = 100;
    const ALTO = 60;
    const mapa = (pintar: (x: number, y: number) => number) => {
      const m = new Float32Array(ANCHO * ALTO);
      for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) m[y * ANCHO + x] = pintar(x, y);
      return m;
    };
    const dentro = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

    it('saca una caja por mancha de texto y le devuelve el margen que el modelo encoge', () => {
      const cajas = cajasDe(mapa((x, y) => (dentro(x, y, 20, 10, 59, 19) ? 0.9 : 0)), ANCHO, ALTO);

      expect(cajas.length).toBe(1);
      expect(cajas[0].cx).toBeCloseTo(39.5, 1);
      expect(cajas[0].cy).toBeCloseTo(14.5, 1);
      expect(cajas[0].angulo).toBe(0);
      // 40 x 10 con margen 40*10*1,6 / (2*(40+10)) = 6,4 por lado.
      expect(cajas[0].largo).toBeCloseTo(52.8, 1);
      expect(cajas[0].alto).toBeCloseTo(22.8, 1);
    });

    it('separa dos manchas que no se tocan', () => {
      const cajas = cajasDe(mapa((x, y) => (dentro(x, y, 5, 10, 30, 18) || dentro(x, y, 60, 10, 90, 18) ? 0.9 : 0.1)), ANCHO, ALTO);

      expect(cajas.map(c => Math.round(c.cx))).toEqual([18, 75]);
    });

    it('descarta las manchas débiles, las diminutas y el texto vertical', () => {
      const cajas = cajasDe(mapa((x, y) => {
        if (dentro(x, y, 5, 5, 40, 12)) return 0.4;
        if (dentro(x, y, 50, 5, 51, 6)) return 0.9;
        if (dentro(x, y, 80, 5, 86, 50)) return 0.9;
        return 0;
      }), ANCHO, ALTO);

      expect(cajas).toEqual([]);
    });

    it('mide la inclinación de una línea torcida', () => {
      // Banda de 6 px de grosor que baja 1 px por cada 5 de avance: unos 11 grados.
      const cajas = cajasDe(mapa((x, y) => (x >= 10 && x <= 80 && Math.abs(y - (20 + (x - 10) / 5)) <= 3 ? 0.9 : 0)), ANCHO, ALTO);

      expect(cajas.length).toBe(1);
      expect(cajas[0].angulo).toBeCloseTo(Math.atan(1 / 5), 1);
      expect(cajas[0].largo).toBeGreaterThan(70);
      expect(cajas[0].alto).toBeLessThan(25);
    });
  });

  describe('decodificar', () => {
    const LETRAS = ['', 'a', 'b', '*', ' '];
    const pasos = (...indices: number[]) => {
      const salida = new Float32Array(indices.length * LETRAS.length).fill(0.01);
      indices.forEach((indice, t) => (salida[t * LETRAS.length + indice] = 0.9));
      return salida;
    };

    it('funde las repeticiones seguidas y quita los huecos', () => {
      const leido = decodificar(pasos(0, 1, 1, 0, 2, 2, 2, 0, 0), 9, LETRAS);

      expect(leido.texto).toBe('ab');
      expect(leido.confianza).toBeCloseTo(0.9, 5);
    });

    it('conserva una letra repetida cuando hay un hueco entre las dos', () => {
      expect(decodificar(pasos(3, 0, 3, 0, 3), 5, LETRAS).texto).toBe('***');
    });

    it('recorta los espacios de los bordes y no inventa nada si no hay letras', () => {
      expect(decodificar(pasos(4, 1, 4, 2, 4), 5, LETRAS).texto).toBe('a b');
      expect(decodificar(pasos(0, 0, 0), 3, LETRAS)).toEqual({ texto: '', confianza: 0 });
    });
  });

  describe('renglonesDe', () => {
    const trozo = (texto: string, cx: number, cy: number, largo: number, angulo = 0): TrozoLeido => ({ texto, cx, cy, largo, alto: 20, angulo });

    it('junta en un renglón los trozos a la misma altura, de izquierda a derecha, con su caja', () => {
      const lineas = renglonesDe([trozo('$ 25.000', 300, 52, 100), trozo('¿Cuánto?', 60, 50, 80), trozo('Fecha', 40, 100, 60)]);

      expect(lineas.map(l => l.text)).toEqual(['¿Cuánto? $ 25.000', 'Fecha']);
      expect(lineas[0].words).toEqual([
        { text: '¿Cuánto?', bbox: { x0: 20, x1: 100, y0: 40, y1: 60 } },
        { text: '$ 25.000', bbox: { x0: 250, x1: 350, y0: 42, y1: 62 } },
      ]);
    });

    it('no mezcla en un renglón dos trozos que están uno encima del otro', () => {
      // La etiqueta queda centrada entre las dos líneas de su valor.
      const lineas = renglonesDe([trozo('Empresa de Obras', 300, 42, 200), trozo('Pago a', 60, 50, 80), trozo('EMPOPASTO', 280, 58, 160)]);

      expect(lineas.map(l => l.text)).toEqual(['Pago a Empresa de Obras', 'EMPOPASTO']);
    });

    it('endereza una foto torcida antes de agrupar', () => {
      const angulo = 0.15;
      // Dos renglones separados 40 px; en cada uno, dos trozos a 400 px de distancia sobre una línea inclinada.
      const girado = (texto: string, x: number, y: number) =>
        trozo(texto, x * Math.cos(angulo) - y * Math.sin(angulo), x * Math.sin(angulo) + y * Math.cos(angulo), 120, angulo);
      const lineas = renglonesDe([girado('TOTAL', 100, 100), girado('96.760', 500, 100), girado('IVA', 100, 140), girado('7.167', 500, 140)]);

      expect(lineas.map(l => l.text)).toEqual(['TOTAL 96.760', 'IVA 7.167']);
    });
  });
});
