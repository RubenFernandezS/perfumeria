using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public interface IClienteRepository
    {
        Task<IEnumerable<ClienteRespuesta>> GetAllClientes();
        Task<Cliente?> GetDetails(int id);
        Task<Cliente?> GetByEmail(string email);
        Task InsertCliente(ClientDTO cliente, string hash);
        Task<bool> UpdateCliente(ClientDTO cliente, string estado, string rol, string? hash);
        Task<string?> DeleteCliente(int id);
        Task UpdateHash(int id, string hash);
        Task<bool> HacerAdmin(string email, string hash);
    }
}
