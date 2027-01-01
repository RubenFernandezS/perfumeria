using WS_EDU.Model;
using Xunit;

namespace WS_EDU.Pruebas;

public class IvaPruebas
{
    // Los mismos casos están en shopapp/src/app/shared/iva.spec.ts: el carrito y el pedido deben coincidir
    [Theory]
    [InlineData(45000, 0.13, 5176.99)]
    [InlineData(170000, 0.13, 19557.52)]
    [InlineData(99.99, 0.13, 11.5)]
    [InlineData(1000, 0.01, 9.9)]
    [InlineData(45000, 0, 0)]
    public void ElPrecioYaLoIncluye(decimal subtotal, decimal tasa, decimal iva) =>
        Assert.Equal(iva, new Concepto { Subtotal = subtotal, Iva = tasa }.IvaIncluido);
}
