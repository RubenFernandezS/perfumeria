using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WS_EDU.Datas;
using WS_EDU.Model;

namespace WS_EDU.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PedidoController : ControllerBase
    {
        private readonly IPedidoRepository _pedidos;

        public PedidoController(IPedidoRepository pedidos)
        {
            _pedidos = pedidos;
        }

        /// <summary>El comprador siempre es quien tiene la sesión: no se puede comprar a nombre de otro.</summary>
        [HttpPost]
        public async Task<IActionResult> Crear([FromBody] PedidoNuevo pedido)
        {
            var id = await _pedidos.InsertPedido(IdCliente, pedido.LstConceptos);
            var creado = await _pedidos.GetPedido(id);
            return StatusCode(StatusCodes.Status201Created, creado);
        }

        /// <summary>Solo los de quien tiene la sesión.</summary>
        [HttpGet("mios")]
        public async Task<IActionResult> GetMios() => Ok(await _pedidos.GetPedidosDe(IdCliente));

        /// <summary>Solo uno propio: uno ajeno responde igual que uno que no existe.</summary>
        [HttpPut("{id:int}/cancelar")]
        public async Task<IActionResult> Cancelar(int id) =>
            await _pedidos.CancelarPedido(id, IdCliente) ? NoContent() : NoExiste();

        [HttpGet, Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> GetTodos() => Ok(await _pedidos.GetAllPedidos());

        [HttpGet("getPedido/{id:int}"), Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> GetPedido(int id)
        {
            var pedido = await _pedidos.GetPedido(id);
            return pedido == null ? NoExiste() : Ok(pedido);
        }

        [HttpPut, Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> Editar([FromBody] PedidoEdicion pedido) =>
            await _pedidos.UpdatePedido(pedido) ? Ok(await _pedidos.GetPedido(pedido.IdFactura)) : NoExiste();

        [HttpDelete("{id:int}"), Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> Eliminar(int id) =>
            await _pedidos.DeletePedido(id) ? NoContent() : NoExiste();

        [HttpPut("updateConcepto"), Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> EditarConcepto([FromBody] Concepto concepto) =>
            await _pedidos.UpdateConcepto(concepto) ? NoContent() : NoExiste();

        [HttpDelete("deleteConcepto/{id:int}"), Authorize(Roles = Cliente.RolAdmin)]
        public async Task<IActionResult> EliminarConcepto(int id) =>
            await _pedidos.DeleteConcepto(id) ? NoContent() : NoExiste();

        private int IdCliente => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        private IActionResult NoExiste() => NotFound(new Aviso("El pedido o artículo no existe"));
    }
}
