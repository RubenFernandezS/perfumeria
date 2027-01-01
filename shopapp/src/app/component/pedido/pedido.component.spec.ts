import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AppModule } from 'src/app/app.module';
import { Perfume } from 'src/app/model/perfume';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { environment } from 'src/environments/environment';
import { PedidoComponent } from './pedido.component';

const api = (ruta: string) => `${environment.baseUrl}/${ruta}`;
const eros = { id: 3, nombre: 'Eros', marca: 'Versace', precioVenta: 45000, iva: 0.13, stock: 10 } as Perfume;
const yara = { id: 34, nombre: 'Yara', marca: 'Lattafa', precioVenta: 80000, iva: 0.13, stock: 11 } as Perfume;
const ana = { idcliente: 1, name: 'Ana', rol: 'cliente' };

describe('Pantalla del carrito', () => {
  let pantalla: ComponentFixture<PedidoComponent>;
  let http: HttpTestingController;
  let carrito: CarritoComprasService;

  /** Abre el carrito con 2 Eros y 1 Yara. El catálogo queda sin responder. */
  function abrir(sesion: typeof ana | null = ana) {
    carrito.poner(eros, 2);
    carrito.poner(yara, 1);
    pantalla = TestBed.createComponent(PedidoComponent);
    pantalla.detectChanges();
    http.expectOne(api('Cliente/sesion')).flush(sesion);
    http.expectOne(api('Demo')).flush(null, { status: 404, statusText: 'Not Found' });
  }

  function responderCatalogo(perfumes: Perfume[]) {
    http.expectOne(api('Perfume')).flush(perfumes);
    pantalla.detectChanges();
  }

  /** Lo que se lee en la pantalla, con espacios normales. */
  const texto = (selector: string) =>
    [...pantalla.nativeElement.querySelectorAll(selector)].map((e: HTMLElement) => e.textContent.replace(/\s+/g, ' ').trim());
  const confirmar = () =>
    [...pantalla.nativeElement.querySelectorAll('button')].find((b: HTMLElement) => /Confirmar/.test(b.textContent)) as HTMLButtonElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [AppModule], providers: [provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    carrito = TestBed.inject(CarritoComprasService);
  });

  it('muestra el total y cuánto de él es IVA', () => {
    abrir();
    responderCatalogo([eros, yara]);

    expect(texto('.suma')).toEqual(['Subtotal sin IVA₡150 442', 'IVA incluido₡19 558', 'Total₡170 000']);
    expect(texto('.avisos p')).toEqual([]);
  });

  it('avisa si cambió un precio y cobra el vigente', () => {
    abrir();
    responderCatalogo([{ ...eros, precioVenta: 50000 }, yara]);

    expect(texto('.avisos p')).toEqual(['El precio de Eros cambió de ₡45 000 a ₡50 000.']);
    expect(texto('.total')).toEqual(['Total₡180 000']);
  });

  it('quita lo agotado y ajusta la cantidad a lo que queda', () => {
    abrir();
    responderCatalogo([{ ...eros, stock: 1 }, { ...yara, stock: 0 }]);

    expect(texto('.avisos p')).toEqual([
      'La cantidad de Eros se ajustó a 1, que es lo disponible.',
      'Yara ya no está disponible y se quitó del carrito.',
    ]);
    expect(texto('.total')).toEqual(['Total₡45 000']);
    expect(carrito.cantidades).toEqual({ 3: 1 });
  });

  it('conserva el carrito si el catálogo no responde', () => {
    abrir();
    http.expectOne(api('Perfume')).error(new ProgressEvent('error'));
    pantalla.detectChanges();

    expect(texto('.avisos p')[0]).toContain('No se pudieron verificar los precios');
    expect(carrito.unidades).toBe(3);
  });

  it('no deja confirmar hasta revisar los precios', () => {
    abrir();
    pantalla.detectChanges();
    expect(confirmar().disabled).toBe(true);

    responderCatalogo([eros, yara]);
    expect(confirmar().disabled).toBe(false);
  });

  it('pide entrar antes de comprar', () => {
    abrir(null);
    responderCatalogo([eros, yara]);

    expect(confirmar()).toBeUndefined();
    expect(texto('.resumen a')).toContain('Entrar para confirmar');
  });

  it('al comprar envía solo qué y cuánto, y vacía el carrito', () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    abrir();
    responderCatalogo([eros, yara]);

    confirmar().click();
    confirmar().click(); // Un doble clic no compra dos veces
    const compra = http.expectOne(api('Pedido'));
    // Sin precios ni total: los pone el servidor
    expect(compra.request.body).toEqual({
      lstConceptos: [{ idPerfume: 3, cantidad: 2 }, { idPerfume: 34, cantidad: 1 }],
    });
    compra.flush({ idFactura: 46 });

    expect(carrito.unidades).toBe(0);
    expect(carrito.leerCarrito().conceptos).toEqual([]);
    expect(navegar).toHaveBeenCalledWith(['/finPedido'], {
      state: { pedido: { idFactura: 46 }, nombres: { 3: 'Eros', 34: 'Yara' } },
    });
  });

  it('si el servidor rechaza la compra, dice por qué y deja intentar de nuevo', () => {
    abrir();
    responderCatalogo([eros, yara]);

    confirmar().click();
    http
      .expectOne(api('Pedido'))
      .flush({ mensaje: 'No hay suficientes existencias de Yara' }, { status: 400, statusText: 'Bad Request' });
    pantalla.detectChanges();

    expect(document.querySelector('mat-snack-bar-container').textContent).toContain('No hay suficientes existencias de Yara');
    expect(carrito.unidades).toBe(3);
    expect(confirmar().disabled).toBe(false);
  });
});
