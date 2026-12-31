using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class Concepto
    {
        public int IdConcepto { get; set; }
        public int Idfactura { get; set; }
        [Range(1, 1000)] public int Cantidad { get; set; }
        [Range(0, 999999.99)] public decimal PrecioUnitario { get; set; }
        public decimal Subtotal { get; set; }
        public int IdPerfume { get; set; }
        public string? Estado { get; set; }
    }
}
