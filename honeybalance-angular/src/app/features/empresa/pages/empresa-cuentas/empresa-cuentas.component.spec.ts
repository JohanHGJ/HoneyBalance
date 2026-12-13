import { TestBed } from '@angular/core/testing';
import { EmpresaCuentasComponent } from './empresa-cuentas.component';
import { EmpresaStoreService } from '../../services/empresa-store.service';
import { EmpresaConfigService } from '../../services/empresa-config.service';

describe('EmpresaCuentasComponent', () => {
  function crear() {
    const store = jasmine.createSpyObj('EmpresaStoreService', ['addCuenta', 'updateCuenta', 'deleteCuenta']);
    TestBed.configureTestingModule({
      providers: [
        { provide: EmpresaStoreService, useValue: store },
        { provide: EmpresaConfigService, useValue: {} },
      ],
    });
    const componente = TestBed.runInInjectionContext(() => new EmpresaCuentasComponent());
    return { componente, store };
  }

  it('permite crear una cuenta con saldo cero', () => {
    const { componente, store } = crear();
    componente.form.set({ nombre: 'Caja menor', banco: 'Efectivo', saldo: 0, tipo: 'efectivo' });
    componente.save();
    expect(store.addCuenta).toHaveBeenCalledWith({ nombre: 'Caja menor', banco: 'Efectivo', saldo: 0, tipo: 'efectivo' });
  });

  it('no guarda una cuenta sin saldo', () => {
    const { componente, store } = crear();
    componente.form.set({ nombre: 'Caja menor', banco: 'Efectivo', saldo: null, tipo: 'efectivo' });
    componente.save();
    expect(store.addCuenta).not.toHaveBeenCalled();
  });
});
