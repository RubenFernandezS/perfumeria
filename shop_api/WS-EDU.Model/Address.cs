using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class Address
    {
        public int IdAddress { get; set; }
        [Required, StringLength(20)] public string CodigoPostal { get; set; } = "";
        [Required, StringLength(15)] public string Provincia { get; set; } = "";
        [Required, StringLength(20)] public string Canton { get; set; } = "";
        [Required, StringLength(30)] public string Distrito { get; set; } = "";
        [Required, StringLength(500)] public string Detalles { get; set; } = "";
        public string? Estado { get; set; }
    }
}
