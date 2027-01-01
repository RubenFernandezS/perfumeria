import { Perfume } from '../model/perfume';
import { CarritoComprasService } from './carrito-compras.service';

const eros = { id: 3, nombre: 'Eros', precioVenta: 45000 } as Perfume;
const yara = { id: 34, nombre: 'Yara', precioVenta: 80000 } as Perfume;

const guardado = (perfumes: unknown, conceptos: unknown) => {
  localStorage.setItem('perfumes', JSON.stringify(perfumes));
  localStorage.setItem('conceptos', JSON.stringify(conceptos));
};

describe('Carrito guardado en el navegador', () => {
  beforeEach(() => localStorage.clear());

  it('sigue ahí al volver a abrir la tienda', () => {
    const carrito = new CarritoComprasService();
    carrito.poner(eros, 2);
    carrito.poner(yara, 1);

    const alVolver = new CarritoComprasService();

    expect(alVolver.unidades).toBe(3);
    expect(alVolver.cantidades).toEqual({ 3: 2, 34: 1 });
  });

  it('poner un perfume que ya está cambia su cantidad, no lo repite', () => {
    const carrito = new CarritoComprasService();
    carrito.poner(eros, 2);
    carrito.poner(eros, 5);

    const { conceptos } = carrito.leerCarrito();

    expect(conceptos).toHaveLength(1);
    expect(conceptos[0]).toMatchObject({ idPerfume: 3, cantidad: 5, subtotal: 225000 });
  });

  it('calcula el subtotal con el precio del perfume, no con el que diga lo guardado', () => {
    guardado([eros], [{ idPerfume: 3, cantidad: 2, precioUnitario: 1, subtotal: 2 }]);

    expect(new CarritoComprasService().leerCarrito().conceptos[0]).toMatchObject({
      precioUnitario: 45000,
      subtotal: 90000,
    });
  });

  it('descarta lo que no se entiende y conserva el resto', () => {
    guardado(
      [eros, null, yara],
      [null, { idPerfume: 99, cantidad: 1 }, { idPerfume: 34, cantidad: 'dos' }, { idPerfume: 34, cantidad: 4 }, { idPerfume: 3, cantidad: 2.7 }],
    );

    const { perfumes, conceptos } = new CarritoComprasService().leerCarrito();

    expect(perfumes.map((p) => p.nombre)).toEqual(['Yara', 'Eros']);
    expect(conceptos.map((c) => c.cantidad)).toEqual([1, 2]);
  });

  it('abre vacío si lo guardado está dañado', () => {
    localStorage.setItem('perfumes', '{{');
    localStorage.setItem('conceptos', '"texto"');

    expect(new CarritoComprasService().unidades).toBe(0);
  });
});
