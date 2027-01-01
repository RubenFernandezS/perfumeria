using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class Pedido
    {
        public const string Pendiente = "Pendiente";
        public const string Enviado = "Enviado";
        /// <summary>Es definitivo: conserva la venta, pero ya no admite cambios.</summary>
        public const string Cancelado = "Cancelado";

        public int IdFactura { get; set; }
        public int IdCliente { get; set; }
        public string? NombreCliente { get; set; }
        public DateTime Fecha { get; set; }
        public decimal Total { get; set; }
        public string Estado { get; set; } = Pendiente;
        public List<Concepto> LstConceptos { get; set; } = new();
        public decimal IvaIncluido => LstConceptos.Sum(c => c.IvaIncluido);
    }

    /// <summary>Lo único que el comprador decide. Cliente, precios, fecha y total los pone el servidor.</summary>
    public class PedidoNuevo
    {
        [Required, MinLength(1), MaxLength(100)]
        public List<ArticuloPedido> LstConceptos { get; set; } = new();
    }

    public class ArticuloPedido
    {
        [Range(1, int.MaxValue)] public int IdPerfume { get; set; }
        [Range(1, 1000)] public int Cantidad { get; set; }
    }

    public class PedidoEdicion
    {
        [Range(1, int.MaxValue)] public int IdFactura { get; set; }
        public DateTime Fecha { get; set; }
        [Required, RegularExpression("Pendiente|Enviado|Cancelado")] public string Estado { get; set; } = "";
    }
}
