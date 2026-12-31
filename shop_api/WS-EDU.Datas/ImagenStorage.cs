using Firebase.Auth;
using Firebase.Storage;
using WS_EDU.Model;

namespace WS_EDU.Datas
{
    /// <summary>Se llena desde la configuración (sección Firebase), nunca desde el código.</summary>
    public class FirebaseOpciones
    {
        public string? ApiKey { get; set; }
        public string? Bucket { get; set; }
        public string? Email { get; set; }
        public string? Password { get; set; }

        public bool Completa => new[] { ApiKey, Bucket, Email, Password }.All(v => !string.IsNullOrWhiteSpace(v));
    }

    public interface IImagenStorage
    {
        Task<string> Subir(Foto foto);
    }

    public class ImagenStorage : IImagenStorage
    {
        private const int MaximoBytes = 5 * 1024 * 1024;
        private readonly FirebaseOpciones _opciones;

        public ImagenStorage(FirebaseOpciones opciones)
        {
            _opciones = opciones;
        }

        public async Task<string> Subir(Foto foto)
        {
            var bytes = Decodificar(foto.FileAsBase64 ?? "");
            var extension = Extension(bytes)
                ?? throw new ReglaException("La imagen debe ser JPG, PNG o WebP");
            if (!_opciones.Completa)
                throw new ReglaException("La subida de imágenes no está configurada en el servidor");

            var auth = await new FirebaseAuthProvider(new FirebaseConfig(_opciones.ApiKey))
                .SignInWithEmailAndPasswordAsync(_opciones.Email, _opciones.Password);

            using var stream = new MemoryStream(bytes);
            // Nombre propio: el del navegador podría reemplazar la foto de otro perfume
            return await new FirebaseStorage(_opciones.Bucket, new FirebaseStorageOptions
            {
                AuthTokenAsyncFactory = () => Task.FromResult(auth.FirebaseToken),
                ThrowOnCancel = true
            })
                .Child("imagenes")
                .Child($"{Guid.NewGuid():N}.{extension}")
                .PutAsync(stream);
        }

        private static byte[] Decodificar(string texto)
        {
            // El navegador manda "data:image/png;base64,AAAA"
            var datos = texto[(texto.IndexOf(',') + 1)..];
            if (datos.Length > MaximoBytes / 3 * 4 + 4)
                throw new ReglaException("La imagen no puede pesar más de 5 MB");
            try
            {
                return Convert.FromBase64String(datos);
            }
            catch (FormatException)
            {
                throw new ReglaException("La imagen llegó dañada");
            }
        }

        /// <summary>Según el contenido real, no según el nombre del archivo.</summary>
        private static string? Extension(byte[] b)
        {
            if (b.Length < 12) return null;
            if (b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "jpg";
            if (b[0] == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "png";
            if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' &&
                b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "webp";
            return null;
        }
    }
}
