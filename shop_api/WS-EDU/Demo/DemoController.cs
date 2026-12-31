using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace WS_EDU.Controllers
{
    /// <summary>Le dice a la página si es una demostración y con qué cuentas entrar.</summary>
    [Route("api/[controller]")]
    [ApiController]
    [AllowAnonymous]
    public class DemoController : ControllerBase
    {
        private readonly IConfiguration _configuracion;

        public DemoController(IConfiguration configuracion)
        {
            _configuracion = configuracion;
        }

        [HttpGet]
        public IActionResult Get() => Demo.Activo(_configuracion)
            ? Ok(new { Activo = true, Demo.HorasReinicio, Demo.Admin, Demo.Cliente, Demo.Clave })
            : Ok(new { Activo = false });
    }
}
