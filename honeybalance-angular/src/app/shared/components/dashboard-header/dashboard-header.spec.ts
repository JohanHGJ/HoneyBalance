import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { DashboardHeaderComponent } from './dashboard-header';
import { AuthService } from '../../../core/services/auth.service';
import { ConfiguracionesUsuarioService } from '../../../core/services/configuraciones-usuario.service';
import { ModalService } from '../../../core/services/modal.service';
import { ThemeService } from '../../../core/services/theme.service';

describe('DashboardHeaderComponent: cambio de versión', () => {
  function crear(etiqueta: string) {
    const router = { navigate: jasmine.createSpy('navigate'), url: '/dashboard' };
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: MatDialog, useValue: {} },
        { provide: ModalService, useValue: {} },
        { provide: AuthService, useValue: { getCurrentUser: () => null, logout: () => {} } },
        { provide: ThemeService, useValue: { isDark: () => true, toggle: () => {} } },
        {
          provide: ConfiguracionesUsuarioService,
          useValue: { configLocal$: of(null), obtenerConfiguracionCombinada: () => null },
        },
      ],
    });
    const fixture = TestBed.createComponent(DashboardHeaderComponent);
    fixture.componentRef.setInput('moduleLabel', etiqueta);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const boton = () => raiz.querySelector<HTMLButtonElement>('.version-movil');
    const opciones = () => [...raiz.querySelectorAll<HTMLButtonElement>('.version-dropdown [role=menuitemradio]')];
    return { fixture, router, boton, opciones };
  }

  it('ofrece el cambio en Personal y lleva a Empresarial al elegirlo', () => {
    const { fixture, router, boton, opciones } = crear('Personal');
    expect(boton()?.textContent).toContain('Personal');
    expect(opciones().length).toBe(0);

    boton()!.click();
    fixture.detectChanges();
    expect(opciones().map((o) => o.getAttribute('aria-checked'))).toEqual(['true', 'false']);

    opciones()[1].click();
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/empresa']);
    expect(opciones().length).toBe(0);
  });

  it('desde Empresarial lleva al panel personal y no navega si se elige la versión activa', () => {
    const { fixture, router, boton, opciones } = crear('Empresarial');
    boton()!.click();
    fixture.detectChanges();
    opciones()[1].click();
    expect(router.navigate).not.toHaveBeenCalled();

    boton()!.click();
    fixture.detectChanges();
    opciones()[0].click();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/dashboard']);
  });

  it('se cierra al tocar fuera y no aparece en Administración', () => {
    const { fixture, boton, opciones } = crear('Personal');
    boton()!.click();
    fixture.detectChanges();
    expect(opciones().length).toBe(2);
    document.body.click();
    fixture.detectChanges();
    expect(opciones().length).toBe(0);

    TestBed.resetTestingModule();
    expect(crear('Administración').boton()).toBeNull();
  });
});
