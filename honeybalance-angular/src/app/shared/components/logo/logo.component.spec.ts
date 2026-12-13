import { TestBed } from '@angular/core/testing';
import { LogoComponent } from './logo.component';

describe('LogoComponent', () => {
  it('dibuja el logotipo como SVG en línea, con nombre accesible y las clases de tamaño recibidas', () => {
    const fixture = TestBed.createComponent(LogoComponent);
    fixture.componentInstance.className = 'w-10 h-10';
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const svg = raiz.querySelector('svg')!;

    expect(raiz.querySelector('img')).toBeNull();
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toContain('HoneyBalance');
    expect(svg.classList.contains('w-10')).toBeTrue();
    expect(svg.querySelectorAll('path').length).toBe(3);
  });
});
