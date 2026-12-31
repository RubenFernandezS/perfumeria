using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public interface IPerfumeRepository
    {
        Task<IEnumerable<Perfume>> GetAllPerfumes();
        Task<IEnumerable<PerfumePublico>> GetPublicos();
        Task<PerfumePublico?> GetPublico(int id);
        Task InsertPerfume(Perfume perfume);
        Task<(bool Existe, string? FotoSobrante)> UpdatePerfume(Perfume perfume);
        Task<(string? Mensaje, string? FotoSobrante)> DeletePerfume(int id);
        // Retorna solo la página pedida + metadatos de paginación
        Task<PagedResult<PerfumeCatalogo>> GetPagedAsync(FilterOptions filters);
        Task<IEnumerable<string>> GetMarcasAsync();
    }
}
