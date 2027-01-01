using System.Net;
using System.Net.Http.Json;
using WS_EDU.Model;
using Xunit;

namespace WS_EDU.Pruebas;

/// <summary>Compras hechas por HTTP, como las hace la página, contra un MySQL de verdad.</summary>
public class CompraPruebas(Tienda tienda) : IClassFixture<Tienda>
{
    private const int Eros = 3, Yara = 34; // ₡45 000 y ₡80 000
    private static CancellationToken Cancelar => TestContext.Current.CancellationToken;

    private static Task<HttpResponseMessage> Comprar(HttpClient quien, params (int Id, int Cantidad)[] articulos) =>
        quien.PostAsJsonAsync("/api/Pedido",
            new { lstConceptos = articulos.Select(a => new { idPerfume = a.Id, cantidad = a.Cantidad }) }, Cancelar);

    private static async Task<Pedido> Leer(HttpResponseMessage respuesta)
    {
        Assert.Equal(HttpStatusCode.Created, respuesta.StatusCode);
        return (await respuesta.Content.ReadFromJsonAsync<Pedido>(Cancelar))!;
    }

    private static Task<HttpResponseMessage> CancelarComo(HttpClient quien, Pedido pedido) =>
        quien.PutAsync($"/api/Pedido/{pedido.IdFactura}/cancelar", null, Cancelar);

    private Task<HttpResponseMessage> CambiarEstado(Pedido pedido, string estado) =>
        tienda.Admin.PutAsJsonAsync("/api/Pedido", new { pedido.IdFactura, pedido.Fecha, estado }, Cancelar);

    private Task<HttpResponseMessage> QuitarArticulo(Pedido pedido) =>
        tienda.Admin.DeleteAsync($"/api/Pedido/deleteConcepto/{pedido.LstConceptos[0].IdConcepto}", Cancelar);

    private Task<HttpResponseMessage> Eliminar(Pedido pedido) =>
        tienda.Admin.DeleteAsync($"/api/Pedido/{pedido.IdFactura}", Cancelar);

    private async Task<Pedido> Buscar(Pedido pedido) =>
        (await tienda.Admin.GetFromJsonAsync<Pedido>($"/api/Pedido/getPedido/{pedido.IdFactura}", Cancelar))!;

    [Fact]
    public async Task CobraElPrecioDeLaBaseYDescuentaLasExistencias()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);

        // Como si alguien modificara la petición para pagar menos
        var respuesta = await tienda.Cliente.PostAsJsonAsync("/api/Pedido", new
        {
            total = 1,
            lstConceptos = new[]
            {
                new { idPerfume = Eros, cantidad = 2, precioUnitario = 1, subtotal = 2 },
                new { idPerfume = Yara, cantidad = 1, precioUnitario = 1, subtotal = 1 }
            }
        }, Cancelar);

        var pedido = await Leer(respuesta);
        Assert.Equal(170000, pedido.Total);
        Assert.Equal(19557.52m, pedido.IvaIncluido);
        Assert.Equal(8, await tienda.Stock(Eros));
    }

    [Fact]
    public async Task SiFaltaUnArticuloNoGuardaNada()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        await tienda.PonerStock(Yara, 1);
        var antes = await tienda.Pedidos();

        var respuesta = await Comprar(tienda.Cliente, (Eros, 1), (Yara, 2));

        Assert.Equal(HttpStatusCode.BadRequest, respuesta.StatusCode);
        Assert.Equal("No hay suficientes existencias de Yara", (await respuesta.Content.ReadFromJsonAsync<Aviso>(Cancelar))!.Mensaje);
        Assert.Equal((10, 1, antes), (await tienda.Stock(Eros), await tienda.Stock(Yara), await tienda.Pedidos()));
    }

    [Fact]
    public async Task ElUltimoFrascoSeVendeUnaSolaVez()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 1);

        var respuestas = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Comprar(tienda.Cliente, (Eros, 1))));

        Assert.Single(respuestas, r => r.StatusCode == HttpStatusCode.Created);
        Assert.Equal(7, respuestas.Count(r => r.StatusCode == HttpStatusCode.BadRequest));
        Assert.Equal(0, await tienda.Stock(Eros));
    }

    [Fact]
    public async Task EliminarUnPedidoPendienteDevuelveLosFrascos()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        var pedido = await Leer(await Comprar(tienda.Cliente, (Eros, 3)));
        Assert.Equal(7, await tienda.Stock(Eros));

        var respuesta = await Eliminar(pedido);

        Assert.Equal(HttpStatusCode.NoContent, respuesta.StatusCode);
        Assert.Equal(10, await tienda.Stock(Eros));
    }

    [Fact]
    public async Task CancelarUnPedidoPropioDevuelveLosFrascosUnaSolaVez()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        await tienda.PonerStock(Yara, 10);
        var pedido = await Leer(await Comprar(tienda.Cliente, (Eros, 3), (Yara, 1)));

        // Como varios clics seguidos
        var respuestas = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => CancelarComo(tienda.Cliente, pedido)));

        Assert.All(respuestas, r => Assert.Equal(HttpStatusCode.NoContent, r.StatusCode));
        Assert.Equal((10, 10), (await tienda.Stock(Eros), await tienda.Stock(Yara)));
        // La venta sigue registrada, con sus artículos
        var guardado = await Buscar(pedido);
        Assert.Equal((Pedido.Cancelado, 215000m, 2), (guardado.Estado, guardado.Total, guardado.LstConceptos.Count));
    }

    [Fact]
    public async Task UnClienteNoCancelaPedidosAjenosNiEnviados()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        var ajeno = await Leer(await Comprar(tienda.Admin, (Eros, 1)));
        var enviado = await Leer(await Comprar(tienda.Cliente, (Eros, 1)));
        await CambiarEstado(enviado, Pedido.Enviado);

        Assert.Equal(HttpStatusCode.Unauthorized, (await CancelarComo(tienda.Visitante, ajeno)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await CancelarComo(tienda.Cliente, ajeno)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await CancelarComo(tienda.Cliente, enviado)).StatusCode);
        Assert.Equal((Pedido.Pendiente, Pedido.Enviado, 8),
            ((await Buscar(ajeno)).Estado, (await Buscar(enviado)).Estado, await tienda.Stock(Eros)));
    }

    [Fact]
    public async Task UnPedidoCanceladoYaNoCambia()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        var pedido = await Leer(await Comprar(tienda.Cliente, (Eros, 3)));
        Assert.Equal(HttpStatusCode.OK, (await CambiarEstado(pedido, Pedido.Cancelado)).StatusCode);
        Assert.Equal(10, await tienda.Stock(Eros));

        // Lo que mandaría una pantalla abierta desde antes
        Assert.Equal(HttpStatusCode.BadRequest, (await CambiarEstado(pedido, Pedido.Pendiente)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await CambiarEstado(pedido, Pedido.Enviado)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await QuitarArticulo(pedido)).StatusCode);
        Assert.Equal(Pedido.Cancelado, (await Buscar(pedido)).Estado);

        // Sus frascos ya habían vuelto: eliminarlo no los suma otra vez
        Assert.Equal(HttpStatusCode.NoContent, (await Eliminar(pedido)).StatusCode);
        Assert.Equal(10, await tienda.Stock(Eros));
    }

    [Fact]
    public async Task UnPedidoEnviadoNoSePierdeNiDevuelveFrascos()
    {
        tienda.Requerir();
        await tienda.PonerStock(Eros, 10);
        var pedido = await Leer(await Comprar(tienda.Cliente, (Eros, 3)));
        await CambiarEstado(pedido, Pedido.Enviado);

        Assert.Equal(HttpStatusCode.BadRequest, (await QuitarArticulo(pedido)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Eliminar(pedido)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await CambiarEstado(pedido, Pedido.Cancelado)).StatusCode);

        var guardado = await Buscar(pedido);
        Assert.Equal((Pedido.Cancelado, 1, 7), (guardado.Estado, guardado.LstConceptos.Count, await tienda.Stock(Eros)));
    }

    [Fact]
    public async Task ComprarYCancelarALaVezNoSeBloqueaNiDescuadra()
    {
        tienda.Requerir();
        int[] perfumes = [2, Eros, 5, 7, 12, 24, Yara, 41];
        foreach (var id in perfumes) await tienda.PonerStock(id, 1000);

        for (var ronda = 0; ronda < 5; ronda++)
            await Task.WhenAll(Enumerable.Range(0, 30).Select(async i =>
            {
                // Cada compra lleva cuatro perfumes que se cruzan con los de las demás
                var articulos = Enumerable.Range(0, 4).Select(n => (perfumes[(i + n * 3) % perfumes.Length], 1)).ToArray();
                var pedido = await Leer(await Comprar(tienda.Cliente, articulos));
                Assert.Equal(HttpStatusCode.NoContent, (await CancelarComo(tienda.Cliente, pedido)).StatusCode);
            }));

        foreach (var id in perfumes) Assert.Equal(1000, await tienda.Stock(id));
    }

    [Fact]
    public async Task CadaQuienVeSoloSusPedidos()
    {
        tienda.Requerir();
        await tienda.PonerStock(Yara, 10);
        var propio = await Leer(await Comprar(tienda.Cliente, (Yara, 2)));
        var ajeno = await Leer(await Comprar(tienda.Admin, (Yara, 1)));

        var pedidos = (await tienda.Cliente.GetFromJsonAsync<List<Pedido>>("/api/Pedido/mios", Cancelar))!;

        Assert.NotEqual(propio.IdCliente, ajeno.IdCliente);
        Assert.All(pedidos, p => Assert.Equal(propio.IdCliente, p.IdCliente));
        // El más nuevo va primero
        Assert.Equal(propio.IdFactura, pedidos[0].IdFactura);
        var articulo = Assert.Single(pedidos[0].LstConceptos);
        Assert.Equal(("Yara", 2, 160000m), (articulo.Nombre, articulo.Cantidad, articulo.Subtotal));
    }

    [Fact]
    public async Task SinSesionNoSeCompraYUnClienteNoVeLosPedidosDeTodos()
    {
        tienda.Requerir();

        Assert.Equal(HttpStatusCode.Unauthorized, (await Comprar(tienda.Visitante, (Eros, 1))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await tienda.Visitante.GetAsync("/api/Pedido/mios", Cancelar)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await tienda.Cliente.GetAsync("/api/Pedido", Cancelar)).StatusCode);
    }
}
