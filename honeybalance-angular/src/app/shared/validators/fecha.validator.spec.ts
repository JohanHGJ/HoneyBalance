import { FormControl } from '@angular/forms';
import { fechaEnRango } from './fecha.validator';

describe('fechaEnRango', () => {
  const validar = (valor: string | null) => fechaEnRango(new FormControl(valor));

  it('acepta vacío y fechas entre 2000 y 2100', () => {
    expect(validar('')).toBeNull();
    expect(validar(null)).toBeNull();
    expect(validar('2000-01-01')).toBeNull();
    expect(validar('2026-12-12T00:00:00')).toBeNull();
    expect(validar('2100-12-31')).toBeNull();
  });

  it('rechaza fechas fuera de rango o mal formadas', () => {
    expect(validar('1999-12-31')).toEqual({ fechaFueraDeRango: true });
    expect(validar('2101-01-01')).toEqual({ fechaFueraDeRango: true });
    expect(validar('12/12/2026')).toEqual({ fechaFueraDeRango: true });
  });
});
