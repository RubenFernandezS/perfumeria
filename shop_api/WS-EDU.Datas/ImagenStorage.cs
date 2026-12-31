using WS_EDU.Model;

namespace WS_EDU.Datas
{
    /// <summary>Se llena desde la configuración (sección Fotos).</summary>
    public class FotosOpciones
    {
        /// <summary>Carpeta del disco donde se guardan.</summary>
        public string? Carpeta { get; set; }

        /// <summary>Prefijo público que se antepone al nombre; termina en "/".</summary>
        public string? Ruta { get; set; }

        public bool Completa => !string.IsNullOrWhiteSpace(Carpeta) && Ruta?.EndsWith('/') == true;
    }

    public interface IImagenStorage
    {
        Task<string> Subir(Foto foto);
        void Borrar(string? ruta);
    }

    public class ImagenStorage : IImagenStorage
    {
        private const int MaximoBytes = 5 * 1024 * 1024;
        private readonly FotosOpciones _opciones;

        public ImagenStorage(FotosOpciones opciones)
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

            // Nombre propio: el del navegador podría reemplazar la foto de otro perfume
            var nombre = $"{Guid.NewGuid():N}.{extension}";
            // Se escribe aparte y luego se mueve: nunca se sirve un archivo a medias
            var temporal = Path.Combine(_opciones.Carpeta!, $".{nombre}.tmp");
            try
            {
                await File.WriteAllBytesAsync(temporal, bytes);
                File.Move(temporal, Path.Combine(_opciones.Carpeta!, nombre));
            }
            catch
            {
                BorrarSinError(temporal);
                throw;
            }
            return _opciones.Ruta + nombre;
        }

        /// <summary>Solo borra fotos propias; las rutas de otro origen se ignoran.</summary>
        public void Borrar(string? ruta)
        {
            if (!_opciones.Completa || ruta == null || !ruta.StartsWith(_opciones.Ruta!, StringComparison.Ordinal))
                return;

            var nombre = ruta[_opciones.Ruta!.Length..];
            // Solo un nombre suelto: una ruta manipulada no puede salir de la carpeta
            if (nombre.Length == 0 || nombre.Contains("..") || nombre.Contains('\\') || Path.GetFileName(nombre) != nombre)
                return;

            BorrarSinError(Path.Combine(_opciones.Carpeta!, nombre));
        }

        /// <summary>Una foto que sobra en el disco no debe hacer fallar la operación.</summary>
        private static void BorrarSinError(string archivo)
        {
            try
            {
                File.Delete(archivo);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException)
            {
            }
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
