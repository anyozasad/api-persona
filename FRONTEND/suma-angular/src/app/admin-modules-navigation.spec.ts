import { routes } from './app.routes';
import { AdminIntegradoComponent } from './component/pages/admin/admin-integrado.component';

describe('Mallqui Gym - enlaces administrativos reales', () => {
  const modulos: Record<string, string> = {
    productos: 'productos',
    clientes: 'clientes',
    pagos: 'pagos',
    reservas: 'reservas',
    membresias: 'membresias',
    entrenadores: 'entrenador',
    clases: 'clases',
    rutinas: 'rutinas',
    asistencias: 'asistencias',
    categorias: 'categorias',
    kardex: 'kardex',
    usuarios: 'usuarios',
    auditoria: 'auditoria',
    reportes: 'reportes-admin'
  };

  Object.entries(modulos).forEach(([ruta, seccion]) => {
    it('abre /' + ruta + ' en su módulo sin devolver al inicio', async () => {
      const definicion = routes.find(r => r.path === ruta);
      expect(definicion).toBeTruthy();
      expect(definicion?.loadComponent).toBeDefined();
      expect(await definicion?.loadComponent?.()).toBe(AdminIntegradoComponent);
      expect(definicion?.data?.['seccion']).toBe(seccion);
      expect(definicion?.redirectTo).toBeUndefined();
      expect(definicion?.canActivate?.length).toBe(2);
    });
  });

  const eliminados: Record<string, string> = {
    proveedores: 'productos', compras: 'productos',
    ventas: 'admin', caja: 'admin', gastos: 'admin', 'historial-ventas': 'admin'
  };

  Object.entries(eliminados).forEach(([ruta, destino]) => {
    it('redirige la ruta eliminada /' + ruta + ' sin abrir su formulario', () => {
      const definicion = routes.find(r => r.path === ruta);
      expect(definicion).toBeTruthy();
      expect(definicion?.redirectTo).toBe(destino);
      expect(definicion?.loadComponent).toBeUndefined();
    });
  });

  it('protege el panel principal y no modifica su diseño', async () => {
    const admin = routes.find(r => r.path === 'admin');
    expect(admin?.loadComponent).toBeDefined();
    expect(await admin?.loadComponent?.()).toBe(AdminIntegradoComponent);
    expect(admin?.canActivate?.length).toBe(2);
  });
});
