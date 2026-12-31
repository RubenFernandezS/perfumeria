using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using WS_EDU.Datas;
using WS_EDU.Model;

namespace WS_EDU.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = Cliente.RolAdmin)]
    public class ClienteController : ControllerBase
    {
        private readonly IClienteRepository _clientes;

        public ClienteController(IClienteRepository clientes)
        {
            _clientes = clientes;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllClient() => Ok(await _clientes.GetAllClientes());

        [HttpPost("login"), AllowAnonymous, EnableRateLimiting("acceso")]
        public async Task<IActionResult> Login([FromBody] Auth data)
        {
            var cliente = await _clientes.GetByEmail(data.Email.Trim());
            var resultado = Claves.Verificar(cliente?.Contrasenia, data.Pass);
            if (cliente == null || resultado == PasswordVerificationResult.Failed || cliente.Estado != Cliente.Activo)
                return Unauthorized(new Aviso("Correo o contraseña incorrectos"));

            if (resultado == PasswordVerificationResult.SuccessRehashNeeded)
            {
                cliente.Contrasenia = Claves.Hash(data.Pass);
                await _clientes.UpdateHash(cliente.Idcliente, cliente.Contrasenia);
            }
            return Ok(await AbrirSesion(cliente));
        }

        [HttpPost("logout"), AllowAnonymous]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return NoContent();
        }

        /// <summary>Quién tiene la sesión abierta. Sin sesión responde 204, no un error.</summary>
        [HttpGet("sesion"), AllowAnonymous]
        public async Task<IActionResult> GetSesion()
        {
            Response.Headers.CacheControl = "no-store";
            if (User.Identity?.IsAuthenticated != true) return NoContent();
            var cliente = await _clientes.GetDetails(MiId);
            return cliente == null ? NoContent() : Ok(new Sesion(cliente.Idcliente, cliente.Nombre, cliente.Rol));
        }

        // En la demostración las cuentas son compartidas: lo que alguien escribiera lo verían los demás
        [HttpPost, AllowAnonymous, EnableRateLimiting("acceso"), NoEnDemo]
        public async Task<IActionResult> CreateCliente([FromBody] ClientDTO nuevo)
        {
            if ((nuevo.Contrasenia ?? "").Length < Claves.Minimo) return ClaveCorta();
            nuevo.Email = nuevo.Email.Trim();
            await _clientes.InsertCliente(nuevo, Claves.Hash(nuevo.Contrasenia!));
            var cliente = await _clientes.GetDetails(nuevo.idcliente);
            return Ok(await AbrirSesion(cliente!));
        }

        [HttpPut, NoEnDemo]
        public async Task<IActionResult> UpdateCliente([FromBody] ResponseClientBackend datos)
        {
            var cambio = datos.Cliente;
            var actual = await _clientes.GetDetails(cambio.idcliente);
            if (actual == null) return NotFound(new Aviso("Cliente no encontrado"));

            var estado = cambio.Estado ?? actual.Estado;
            var rol = cambio.Rol ?? actual.Rol;
            if (estado is not (Cliente.Activo or Cliente.Inactivo) || rol is not (Cliente.RolAdmin or Cliente.RolCliente))
                return BadRequest(new Aviso("Estado o rol no válido"));
            if (actual.Idcliente == MiId && (estado != actual.Estado || rol != actual.Rol))
                return BadRequest(new Aviso("No puede cambiar su propio rol ni desactivarse"));

            string? hash = null;
            if (!string.IsNullOrEmpty(cambio.Contrasenia))
            {
                if (cambio.Contrasenia.Length < Claves.Minimo) return ClaveCorta();
                hash = Claves.Hash(cambio.Contrasenia);
            }
            cambio.Email = cambio.Email.Trim();
            if (!await _clientes.UpdateCliente(cambio, estado, rol, hash))
                return NotFound(new Aviso("Cliente no encontrado"));

            // Su sesión se identifica con la contraseña anterior: se renueva para no cerrarla
            if (hash != null && actual.Idcliente == MiId)
                await AbrirSesion((await _clientes.GetDetails(MiId))!);
            return Ok(new { message = "Ok" });
        }

        [HttpDelete("{id:int}"), NoEnDemo]
        public async Task<IActionResult> DeleteCliente(int id)
        {
            if (id == MiId) return BadRequest(new Aviso("No puede eliminar su propia cuenta"));
            var mensaje = await _clientes.DeleteCliente(id);
            return mensaje == null ? NotFound(new Aviso("Cliente no encontrado")) : Ok(new Aviso(mensaje));
        }

        private int MiId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        private IActionResult ClaveCorta() =>
            BadRequest(new Aviso($"La contraseña debe tener al menos {Claves.Minimo} caracteres"));

        private async Task<Sesion> AbrirSesion(Cliente cliente)
        {
            var identidad = new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, cliente.Idcliente.ToString()),
                new Claim(ClaimTypes.Role, cliente.Rol),
                new Claim("sello", Claves.Sello(cliente.Contrasenia))
            }, CookieAuthenticationDefaults.AuthenticationScheme);
            await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identidad));
            return new Sesion(cliente.Idcliente, cliente.Nombre, cliente.Rol);
        }
    }
}
