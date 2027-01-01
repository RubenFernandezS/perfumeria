import { ivaIncluidoEnCentimos } from './iva';

describe('IVA incluido en el precio', () => {
  // Los mismos casos están en shop_api/WS-EDU.Pruebas/IvaPruebas.cs: el carrito y el pedido deben coincidir
  it.each([
    [45000, 0.13, 5176.99],
    [170000, 0.13, 19557.52],
    [99.99, 0.13, 11.5],
    [1000, 0.01, 9.9],
    [45000, 0, 0],
  ])('₡%s con tasa %s lleva ₡%s', (subtotal, tasa, iva) => {
    expect(ivaIncluidoEnCentimos(Math.round(subtotal * 100), tasa)).toBe(Math.round(iva * 100));
  });
});
