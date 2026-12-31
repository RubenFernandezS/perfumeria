using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    /// <summary>Perfume completo, solo para administración.</summary>
    public class Perfume
    {
        public int Id { get; set; }
        [Required, StringLength(100)] public string Nombre { get; set; } = "";
        [Required, StringLength(45)] public string Marca { get; set; } = "";
        [Range(0, 999999.99)] public decimal PrecioVenta { get; set; }
        [Range(0, 999999.99)] public decimal PrecioCompra { get; set; }
        [Required, StringLength(20)] public string Presentacion { get; set; } = "";
        [StringLength(500)] public string? Descripcion { get; set; }
        [Range(0, 1)] public decimal Iva { get; set; }
        [Required, StringLength(10)] public string Genero { get; set; } = "";
        [Range(0, 1000000)] public int Stock { get; set; }
        [Required, RegularExpression("Activo|Inactivo")] public string Estado { get; set; } = "Activo";
        /// <summary>La pone el servidor al subir la foto; lo que llegue del navegador se ignora.</summary>
        public string? RutaImagen { get; set; }
    }

    /// <summary>Lo que ve cualquier visitante: sin precio de compra.</summary>
    public class PerfumePublico
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = "";
        public string Marca { get; set; } = "";
        public decimal PrecioVenta { get; set; }
        public string Presentacion { get; set; } = "";
        public string? Descripcion { get; set; }
        public decimal Iva { get; set; }
        public string Genero { get; set; } = "";
        public int Stock { get; set; }
        public string Estado { get; set; } = "";
        public string? RutaImagen { get; set; }
    }
}
