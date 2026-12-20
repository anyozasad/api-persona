import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SunatEmisionComponent } from './sunat-emision.component';

describe('Vista previa de Pagos y SUNAT', () => {
  for (const origen of ['pago', 'venta'] as const) {
    it('muestra el importe de ' + origen + ' sin emitir cuando el servicio está desactivado o pendiente', () => {
      TestBed.configureTestingModule({
        imports: [SunatEmisionComponent],
        providers: [provideHttpClient(), provideHttpClientTesting()]
      });
      const http = TestBed.inject(HttpTestingController);
      const fixture = TestBed.createComponent(SunatEmisionComponent);
      const concepto = origen === 'pago' ? 'Plan mensual' : 'Venta de productos';
      Object.assign(fixture.componentInstance, { origen, id: 12, cliente: 'Cliente de prueba', total: 45, concepto });
      fixture.detectChanges();
      const raiz: ShadowRoot = fixture.nativeElement.shadowRoot;
      raiz.querySelector('button')!.click();
      const estado = http.expectOne({method: 'GET', url: '/api/sunat/' + origen + '/12'});
      if (origen === 'pago') {
        estado.flush({modo: 'desactivado', estado: 'DESACTIVADA'});
      } else {
        estado.flush({message: 'Route missing'}, {status: 404, statusText: 'Not Found'});
      }
      fixture.detectChanges();
      const panel = raiz.querySelector('dialog')!;
      expect(panel.open).toBeTrue();
      expect(panel.textContent).toContain('Sin valor tributario');
      expect(panel.textContent).toContain(concepto);
      expect(panel.textContent).toContain('S/ 45.00');
      expect(panel.textContent).not.toContain('Route missing');
      expect(panel.querySelector('button[type=submit]')).toBeNull();
      panel.close();
      http.verify();
    });
  }
});
