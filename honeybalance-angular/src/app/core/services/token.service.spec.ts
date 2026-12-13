import { TokenService } from './token.service';

export function jwtDePrueba(carga: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(carga));
  const base64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `cabecera.${base64}.firma`;
}

describe('TokenService', () => {
  const usuario = { usuarioId: 7, nombreCompleto: 'José Pérez', email: 'jose@example.com' };
  const enUnaHora = () => new Date(Date.now() + 3_600_000).toISOString();

  beforeEach(() => localStorage.clear());

  it('guarda el token y el usuario, y otra instancia los lee de localStorage', () => {
    new TokenService().setToken('abc', enUnaHora(), usuario);

    const otra = new TokenService();
    expect(otra.getToken()).toBe('abc');
    expect(otra.getUserInfo()).toEqual(usuario);
    expect(otra.isTokenValid()).toBeTrue();
  });

  it('un token vencido sin token de refresco deja de ser válido y se borra', () => {
    const servicio = new TokenService();
    servicio.setToken('abc', new Date(Date.now() - 1000).toISOString(), usuario);

    expect(servicio.isTokenValid()).toBeFalse();
    expect(servicio.getToken()).toBeNull();
    expect(localStorage.getItem('honeybalance_token')).toBeNull();
  });

  it('un token vencido con token de refresco conserva la sesión para poder renovarla', () => {
    const servicio = new TokenService();
    servicio.setToken('abc', new Date(Date.now() - 1000).toISOString(), usuario);
    servicio.setRefreshToken('refresco');

    expect(servicio.isTokenExpired()).toBeTrue();
    expect(servicio.isTokenValid()).toBeTrue();
    expect(servicio.getToken()).toBe('abc');
    expect(servicio.getRefreshToken()).toBe('refresco');
  });

  it('una fecha de vencimiento ilegible se trata como vencida', () => {
    const servicio = new TokenService();
    servicio.setToken('abc', 'no-es-fecha', usuario);

    expect(servicio.isTokenExpired()).toBeTrue();
  });

  it('lee el contenido del JWT en base64url con caracteres no ASCII', () => {
    const servicio = new TokenService();
    servicio.setToken(jwtDePrueba({ sub: '7', role: 'Administrador', name: 'José Ñandú' }), enUnaHora(), usuario);

    expect(servicio.decodeToken()).toEqual(jasmine.objectContaining({ role: 'Administrador', name: 'José Ñandú' }));
  });

  it('un token mal formado o un usuario corrupto no rompen la lectura', () => {
    localStorage.setItem('honeybalance_token', 'sin-puntos');
    localStorage.setItem('honeybalance_user', '{corrupto');
    spyOn(console, 'warn');
    const servicio = new TokenService();

    expect(servicio.decodeToken()).toBeNull();
    expect(servicio.getUserInfo()).toBeNull();
  });
});
