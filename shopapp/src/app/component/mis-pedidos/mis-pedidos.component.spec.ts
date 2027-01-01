import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppModule } from 'src/app/app.module';
import { environment } from 'src/environments/environment';
import { MisPedidosComponent } from './mis-pedidos.component';

const yara = { idConcepto: 9, idPerfume: 34, nombre: 'Yara', cantidad: 2, subtotal: 160000 };
const pedido = {
  idFactura: 46, fecha: '2027-01-01T00:00:00', estado: 'Pendiente', total: 160000, ivaIncluido: 18407.08, lstConceptos: [yara],
};

describe('Mis pedidos', () => {
  let pantalla: ComponentFixture<MisPedidosComponent>;
  let http: HttpTestingController;

  const peticion = () => http.expectOne(`${environment.baseUrl}/Pedido/mios`);
  const texto = (selector: string) =>
    [...pantalla.nativeElement.querySelectorAll(selector)].map((e: HTMLElement) => e.textContent.replace(/\s+/g, ' ').trim());

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    pantalla = TestBed.createComponent(MisPedidosComponent);
    pantalla.detectChanges();
  });

  it('muestra cada pedido con su estado y sus perfumes', () => {
    peticion().flush([pedido, { ...pedido, idFactura: 29, estado: 'Enviado' }]);
    pantalla.detectChanges();

    expect(texto('h2')).toEqual(['Pedido 46', 'Pedido 29']);
    expect(texto('.estado')).toEqual(['Por enviar', 'Enviado']);
    expect(texto('section:first-of-type .datos > p')).toEqual(['1 ene 2027', 'Por enviar', '₡160 000', 'IVA incluido: ₡18 407']);
    expect(texto('section:first-of-type li')).toEqual(['Yara2 por ₡160 000']);
  });

  it('el cliente cancela un pedido que no se ha enviado', () => {
    peticion().flush([{ ...pedido }, { ...pedido, idFactura: 29, estado: 'Enviado' }]);
    pantalla.detectChanges();
    // Uno enviado ya no se puede cancelar
    expect(texto('summary')).toEqual(['Cancelar el pedido']);

    pantalla.nativeElement.querySelector('details button').click();
    const cancelar = http.expectOne(`${environment.baseUrl}/Pedido/46/cancelar`);
    expect(cancelar.request.method).toBe('PUT');
    cancelar.flush(null);
    pantalla.detectChanges();

    expect(texto('.estado')).toEqual(['Cancelado', 'Enviado']);
    expect(texto('details')).toEqual([]);
  });

  it('si el pedido se envió mientras tanto, lo dice y muestra su estado', () => {
    peticion().flush([pedido]);
    pantalla.detectChanges();

    pantalla.nativeElement.querySelector('details button').click();
    http.expectOne(`${environment.baseUrl}/Pedido/46/cancelar`)
      .flush({ mensaje: 'El pedido ya se envió y no se puede cancelar' }, { status: 400, statusText: 'Bad Request' });
    peticion().flush([{ ...pedido, estado: 'Enviado' }]);
    pantalla.detectChanges();

    expect(document.body.textContent).toContain('El pedido ya se envió y no se puede cancelar');
    expect(texto('.estado')).toEqual(['Enviado']);
  });

  it('si no hay pedidos, lleva al catálogo', () => {
    peticion().flush([]);
    pantalla.detectChanges();

    expect(texto('.cabecera p')).toEqual(['Todavía no ha hecho ninguno.']);
    expect(texto('.cabecera a')).toEqual(['Ver el catálogo']);
  });

  it('si el servidor no responde, lo dice y deja intentar de nuevo', () => {
    peticion().flush(null, { status: 503, statusText: 'Service Unavailable' });
    pantalla.detectChanges();
    expect(texto('[role=alert]')).toEqual(['El servicio no está disponible. Intente más tarde.']);

    pantalla.nativeElement.querySelector('.cabecera button').click();
    peticion().flush([pedido]);
    pantalla.detectChanges();
    expect(texto('h2')).toEqual(['Pedido 46']);
    expect(texto('[role=alert]')).toEqual([]);
  });
});
