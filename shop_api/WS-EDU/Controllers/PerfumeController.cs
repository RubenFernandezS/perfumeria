using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WS_EDU.Datas;
using WS_EDU.Model;

namespace WS_EDU.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = Cliente.RolAdmin)]
    public class PerfumeController : ControllerBase
    {
        private readonly IPerfumeRepository _perfumes;
        private readonly IImagenStorage _imagenes;

        public PerfumeController(IPerfumeRepository perfumes, IImagenStorage imagenes)
        {
            _perfumes = perfumes;
            _imagenes = imagenes;
        }

        // ---- Públicos ----

        [HttpGet, AllowAnonymous]
        public async Task<IActionResult> GetPublicos() => Ok(await _perfumes.GetPublicos());

        [HttpGet("{id:int}"), AllowAnonymous]
        public async Task<IActionResult> GetPublico(int id)
        {
            var perfume = await _perfumes.GetPublico(id);
            return perfume == null ? NoExiste() : Ok(perfume);
        }

        [HttpGet("Catalogo"), AllowAnonymous]
        public async Task<IActionResult> GetPaged([FromQuery] FilterOptions filters) => Ok(await _perfumes.GetPagedAsync(filters));

        [HttpGet("Catalogo/Marcas"), AllowAnonymous]
        public async Task<IActionResult> GetMarcas() => Ok(await _perfumes.GetMarcasAsync());

        // ---- Administración ----

        [HttpGet("admin")]
        public async Task<IActionResult> GetTodos() => Ok(await _perfumes.GetAllPerfumes());

        [HttpPost]
        public async Task<IActionResult> CreatePerfume([FromBody] Respuesta datos)
        {
            var nueva = await SubirSiHay(datos.Foto);
            datos.Perfume.RutaImagen = nueva ?? "";
            try
            {
                await _perfumes.InsertPerfume(datos.Perfume);
            }
            catch
            {
                _imagenes.Borrar(nueva);
                throw;
            }
            return StatusCode(StatusCodes.Status201Created, new Aviso("Ok"));
        }

        [HttpPut]
        public async Task<IActionResult> UpdatePerfume([FromBody] Respuesta datos)
        {
            var nueva = await SubirSiHay(datos.Foto);
            datos.Perfume.RutaImagen = nueva;
            bool existe;
            string? sobrante;
            try
            {
                (existe, sobrante) = await _perfumes.UpdatePerfume(datos.Perfume);
            }
            catch
            {
                _imagenes.Borrar(nueva);
                throw;
            }

            if (!existe)
            {
                _imagenes.Borrar(nueva);
                return NoExiste();
            }
            _imagenes.Borrar(sobrante);
            return Ok(new Aviso("Ok"));
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeletePerfume(int id)
        {
            var (mensaje, sobrante) = await _perfumes.DeletePerfume(id);
            if (mensaje == null) return NoExiste();
            _imagenes.Borrar(sobrante);
            return Ok(new Aviso(mensaje));
        }

        private async Task<string?> SubirSiHay(Foto? foto) =>
            string.IsNullOrEmpty(foto?.FileAsBase64) ? null : await _imagenes.Subir(foto);

        private IActionResult NoExiste() => NotFound(new Aviso("Perfume no encontrado"));
    }
}
