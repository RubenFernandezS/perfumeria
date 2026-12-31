using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MySqlConnector;
using WS_EDU.Model;

namespace WS_EDU
{
    /// <summary>
    /// Modo demostración (Demo:Activo): datos inventados que se borran y se vuelven a
    /// crear al arrancar y cada HorasReinicio. Las claves son públicas a propósito.
    /// </summary>
    public static class Demo
    {
        public const int HorasReinicio = 6;
        public const string Admin = "admin@example.com";
        public const string Cliente = "cliente@example.com";
        public const string Clave = "demo-1234";

        public static bool Activo(IConfiguration configuracion) => configuracion.GetValue<bool>("Demo:Activo");

        /// <summary>
        /// La misma conexión, pero siempre a una base terminada en _demo: así el
        /// reinicio no puede borrar la base real.
        /// </summary>
        public static string Conexion(string conexion)
        {
            var partes = new MySqlConnectionStringBuilder(conexion);
            var nombre = partes.Database == "" ? "edu" : partes.Database;
            partes.Database = nombre.EndsWith("_demo", StringComparison.Ordinal) ? nombre : nombre + "_demo";
            return partes.ConnectionString;
        }
    }

    /// <summary>Rechaza la petición en el modo demostración.</summary>
    [AttributeUsage(AttributeTargets.Method)]
    public class NoEnDemoAttribute : Attribute, IResourceFilter
    {
        public void OnResourceExecuting(ResourceExecutingContext context)
        {
            if (!Demo.Activo(context.HttpContext.RequestServices.GetRequiredService<IConfiguration>())) return;
            context.Result = new ObjectResult(new Aviso("Esto no se puede cambiar en la demostración."))
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
        }

        public void OnResourceExecuted(ResourceExecutedContext context) { }
    }
}
