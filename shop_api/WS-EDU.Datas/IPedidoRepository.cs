using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public interface IPedidoRepository
    {
        Task<IEnumerable<Pedido>> GetAllPedidos();
        Task<IEnumerable<Pedido>> GetPedidosDe(int idCliente);
        Task<Pedido?> GetPedido(int id);
        Task<int> InsertPedido(int idCliente, IEnumerable<ArticuloPedido> articulos);
        Task<bool> UpdatePedido(PedidoEdicion pedido);
        Task<bool> CancelarPedido(int id, int idCliente);
        Task<bool> DeletePedido(int id);
        Task<bool> UpdateConcepto(Concepto concepto);
        Task<bool> DeleteConcepto(int id);
    }
}
