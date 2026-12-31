using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    /// <summary>Datos que llegan del navegador al registrar o editar un cliente.</summary>
    public class ClientDTO
    {
        [Range(1, int.MaxValue)] public int idcliente { get; set; }
        [Required, StringLength(80)] public string Name { get; set; } = "";
        [Required, StringLength(80)] public string Apellido { get; set; } = "";
        [Required, EmailAddress, StringLength(100)] public string Email { get; set; } = "";
        /// <summary>Obligatoria al registrarse. Al editar, vacía significa "no cambiarla".</summary>
        [StringLength(100)] public string? Contrasenia { get; set; }
        [Required, StringLength(10)] public string Telefono { get; set; } = "";
        public string? Estado { get; set; }
        public string? Rol { get; set; }
        [Required] public Address Address { get; set; } = new();
    }

    /// <summary>Datos de un cliente que salen de la API. No tiene contraseña a propósito.</summary>
    public class ClienteRespuesta
    {
        public int Idcliente { get; set; }
        public string Name { get; set; } = "";
        public string Apellido { get; set; } = "";
        public string Email { get; set; } = "";
        public string Telefono { get; set; } = "";
        public string Estado { get; set; } = "";
        public string Rol { get; set; } = "";
        public Address? Address { get; set; }
    }

    /// <summary>Lo mínimo que la página necesita saber de quien inició sesión.</summary>
    public record Sesion(int Idcliente, string Name, string Rol);
}
