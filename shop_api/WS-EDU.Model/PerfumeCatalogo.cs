namespace WS_EDU.Model
{
    public class PerfumeCatalogo
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = "";
        public string Marca { get; set; } = "";
        public decimal PrecioVenta { get; set; }
        public List<string> Imagenes { get; set; } = new();
        public string? Descripcion { get; set; }
        public string Presentacion { get; set; } = "";
        public string Genero { get; set; } = "";
        public string Estado { get; set; } = "";
    }
}
