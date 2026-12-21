import { fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { RegisterComponent } from './register.component';

describe('Registro del cliente - continuación del flujo', () => {
  function crear(parametros: Record<string,string>) {
    const router = { navigate: jasmine.createSpy('navigate').and.returnValue(Promise.resolve(true)) };
    const auth = { register: jasmine.createSpy('register').and.returnValue(of({mensaje:'Creado'})) };
    const route = { snapshot: { queryParamMap: { get: (clave:string) => parametros[clave] ?? null } } };
    const component = new RegisterComponent(router as any, auth as any, route as any);
    component.nombre='Ana';
    component.apellido='Pérez';
    component.dni='12345678';
    component.email='ana@ejemplo.com';
    component.password='claveSegura123';
    component.confirmarPassword='claveSegura123';
    component.terminos=true;
    return {component,router,auth};
  }

  it('conserva el plan tras crear cuenta nueva', fakeAsync(() => {
    const {component,router,auth}=crear({plan:'9',destino:'pagos'});
    component.registrar();
    tick(650);
    expect(auth.register).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/usuario'],{
      queryParams:{modulo:'pagos',plan:'9'}
    });
  }));

  it('conserva clase y fecha de reserva tras crear cuenta nueva', fakeAsync(() => {
    const {component,router}=crear({destino:'reservar',clase:'4',fecha:'2026-12-07'});
    component.registrar();
    tick(650);
    expect(router.navigate).toHaveBeenCalledWith(['/reservar'],{
      queryParams:{clase:'4',fecha:'2026-12-07'}
    });
  }));

  it('abre el portal sin parámetros cuando el registro es normal', fakeAsync(() => {
    const {component,router}=crear({});
    component.registrar();
    tick(650);
    expect(router.navigate).toHaveBeenCalledWith(['/usuario'],undefined);
  }));
});
