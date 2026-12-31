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
        private readonly bool _enDemo;

        public PerfumeController(IPerfumeRepository perfumes, IImagenStorage imagenes, IConfiguration configuracion)
        {
            _perfumes = perfumes;
            _imagenes = imagenes;
            _enDemo = Demo.Activo(configuracion);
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
            if (FotoEnDemo(datos.Foto)) return SinFotos();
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
            if (FotoEnDemo(datos.Foto)) return SinFotos();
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
            BorrarSobrante(sobrante);
            return Ok(new Aviso("Ok"));
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeletePerfume(int id)
        {
            var (mensaje, sobrante) = await _perfumes.DeletePerfume(id);
            if (mensaje == null) return NoExiste();
            BorrarSobrante(sobrante);
            return Ok(new Aviso(mensaje));
        }

        private async Task<string?> SubirSiHay(Foto? foto) =>
            string.IsNullOrEmpty(foto?.FileAsBase64) ? null : await _imagenes.Subir(foto);

        // En la demostración cualquiera podría publicar imágenes en el dominio
        private bool FotoEnDemo(Foto? foto) => _enDemo && !string.IsNullOrEmpty(foto?.FileAsBase64);

        private IActionResult SinFotos() =>
            StatusCode(StatusCodes.Status403Forbidden, new Aviso("En la demostración no se pueden subir fotos."));

        // En la demostración no se borra ninguna foto: el reinicio devuelve el perfume, pero no el archivo
        private void BorrarSobrante(string? ruta)
        {
            if (!_enDemo) _imagenes.Borrar(ruta);
        }

        private IActionResult NoExiste() => NotFound(new Aviso("Perfume no encontrado"));
    }
}
