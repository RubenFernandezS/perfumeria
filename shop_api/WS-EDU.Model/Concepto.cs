using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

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
        /// <summary>Tasa vigente al comprar.</summary>
        public decimal Iva { get; set; }
        /// <summary>El precio ya trae el IVA: esto es solo el desglose.</summary>
        public decimal IvaIncluido => Iva > 0
            ? Math.Round(Subtotal - Subtotal / (1 + Iva), 2, MidpointRounding.AwayFromZero)
            : 0;

        // Del perfume. Solo vienen en los pedidos del cliente: la gestión ya tiene la lista completa
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string? Nombre { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string? RutaImagen { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] public string? Color { get; set; }
    }
}
