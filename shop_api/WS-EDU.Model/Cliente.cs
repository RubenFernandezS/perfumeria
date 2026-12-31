namespace WS_EDU.Model
{
    /// <summary>Fila de la tabla cliente. Uso interno: incluye el hash de la contraseña.</summary>
    public class Cliente
    {
        public const string RolAdmin = "admin";
        public const string RolCliente = "client";
        public const string Activo = "Activo";
        public const string Inactivo = "Inactivo";

        public int Idcliente { get; set; }
        public string Nombre { get; set; } = "";
        public string Apellido { get; set; } = "";
        public string Email { get; set; } = "";
        public string Contrasenia { get; set; } = "";
        public int IdAddress { get; set; }
        public string Telefono { get; set; } = "";
        public string Estado { get; set; } = "";
        public string Rol { get; set; } = "";
    }
}
