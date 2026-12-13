import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AvisoVersionComponent } from './aviso-version.component';

describe('AvisoVersionComponent', () => {
  function crear() {
    const versionUpdates = new Subject<{ type: string }>();
    const sw = { isEnabled: true, versionUpdates, checkForUpdate: jasmine.createSpy().and.resolveTo(false) };
    TestBed.configureTestingModule({ providers: [{ provide: SwUpdate, useValue: sw }] });
    const fixture = TestBed.createComponent(AvisoVersionComponent);
    fixture.detectChanges();
    const boton = () => (fixture.nativeElement as HTMLElement).querySelector('button');
    return { fixture, versionUpdates, sw, boton };
  }

  it('no muestra nada mientras no haya una versión lista', () => {
    const { fixture, versionUpdates, boton } = crear();
    versionUpdates.next({ type: 'VERSION_DETECTED' });
    fixture.detectChanges();
    expect(boton()).toBeNull();
  });

  it('ofrece actualizar cuando la versión nueva ya se descargó y recarga al tocarlo', () => {
    const { fixture, versionUpdates, boton } = crear();
    const recargar = spyOn(fixture.componentInstance, 'recargar');
    versionUpdates.next({ type: 'VERSION_READY' });
    fixture.detectChanges();
    expect(boton()?.textContent).toContain('Actualizar');
    boton()!.click();
    expect(recargar).toHaveBeenCalled();
  });

  it('busca una versión nueva cuando la app vuelve a primer plano', () => {
    const { sw } = crear();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(sw.checkForUpdate).toHaveBeenCalled();
  });
});
