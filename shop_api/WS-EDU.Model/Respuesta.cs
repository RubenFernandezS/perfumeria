using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class Respuesta
    {
        public string? Mensaje { get; set; }
        public Foto? Foto { get; set; }
        [Required] public Perfume Perfume { get; set; } = new();
    }

    /// <summary>Un aviso pensado para mostrarse al usuario.</summary>
    public record Aviso(string Mensaje);

    /// <summary>La petición no se puede cumplir; el mensaje sí se le muestra al usuario.</summary>
    public class ReglaException : Exception
    {
        public ReglaException(string mensaje) : base(mensaje) { }
    }
}
