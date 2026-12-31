using Microsoft.AspNetCore.Identity;
using WS_EDU.Datas;

namespace WS_EDU
{
    /// <summary>Carga los datos de la demostración al arrancar y los reinicia cada cierto tiempo.</summary>
    public class DemoReinicio : BackgroundService
    {
        private readonly DemoRepository _repositorio;
        private readonly ILogger<DemoReinicio> _logger;

        public DemoReinicio(DemoRepository repositorio, ILogger<DemoReinicio> logger)
        {
            _repositorio = repositorio;
            _logger = logger;
        }

        // Si los datos no se pueden preparar, la API no arranca
        public override async Task StartAsync(CancellationToken cancelar)
        {
            await Reiniciar(cancelar);
            await base.StartAsync(cancelar);
        }

        protected override async Task ExecuteAsync(CancellationToken cancelar)
        {
            using var reloj = new PeriodicTimer(TimeSpan.FromHours(Demo.HorasReinicio));
            while (await reloj.WaitForNextTickAsync(cancelar))
            {
                try
                {
                    await Reiniciar(cancelar);
                }
                catch (Exception e) when (!cancelar.IsCancellationRequested)
                {
                    _logger.LogError(e, "No se pudo reiniciar la demostración; se intentará en el próximo turno");
                }
            }
        }

        private async Task Reiniciar(CancellationToken cancelar)
        {
            await _repositorio.Reiniciar(DemoDatos.Crear(DateTime.UtcNow), new[] { Demo.Admin, Demo.Cliente },
                HashDeAcceso, cancelar);
            _logger.LogInformation("Datos de la demostración reiniciados");
        }

        // El hash lleva sal: uno nuevo cambiaría el sello y cerraría las sesiones abiertas
        private static string HashDeAcceso(string? actual) =>
            actual != null && Claves.Verificar(actual, Demo.Clave) != PasswordVerificationResult.Failed
                ? actual
                : Claves.Hash(Demo.Clave);
    }
}
