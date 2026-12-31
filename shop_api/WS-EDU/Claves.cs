using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using WS_EDU.Datas;
using WS_EDU.Model;

namespace WS_EDU
{
    /// <summary>Contraseñas con hash (PBKDF2 con sal, el de ASP.NET Identity).</summary>
    public static class Claves
    {
        public const int Minimo = 8;
        private static readonly PasswordHasher<Cliente> Hasher = new();
        private static readonly Cliente Nadie = new();
        // Para gastar el mismo tiempo cuando el correo no existe
        private static readonly string HashDeRelleno = Hash(Guid.NewGuid().ToString());

        public static string Hash(string clave) => Hasher.HashPassword(Nadie, clave);

        public static PasswordVerificationResult Verificar(string? hash, string clave)
        {
            if (string.IsNullOrEmpty(hash))
            {
                Hasher.VerifyHashedPassword(Nadie, HashDeRelleno, clave);
                return PasswordVerificationResult.Failed;
            }
            try
            {
                return Hasher.VerifyHashedPassword(Nadie, hash, clave);
            }
            catch (FormatException) // valor antiguo en texto plano: no se acepta
            {
                return PasswordVerificationResult.Failed;
            }
        }

        /// <summary>Cambia con la contraseña: así, cambiarla cierra las sesiones abiertas.</summary>
        public static string Sello(string hash) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(hash)))[..16];

        /// <summary>Uso en el servidor: WS-EDU clave-admin correo   (lee la contraseña de la entrada estándar)</summary>
        public static async Task<int> CambiarAdmin(string email, IClienteRepository clientes)
        {
            var clave = Console.ReadLine() ?? "";
            if (clave.Length < Minimo)
            {
                Console.Error.WriteLine($"La contraseña debe tener al menos {Minimo} caracteres");
                return 1;
            }
            if (!await clientes.HacerAdmin(email, Hash(clave)))
            {
                Console.Error.WriteLine("No hay ningún cliente con ese correo");
                return 1;
            }
            Console.WriteLine("Listo: la cuenta es administradora y tiene la contraseña nueva");
            return 0;
        }
    }
}
