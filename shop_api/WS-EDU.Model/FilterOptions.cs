using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class FilterOptions
    {
        [Range(1, 100000)] public int Page { get; set; } = 1;
        [Range(1, 50)] public int PageSize { get; set; } = 10;
        [StringLength(100)] public string? Search { get; set; }
        [StringLength(45)] public string? Marca { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public string? SortBy { get; set; }
        public string? SortOrder { get; set; } = "asc";
    }
}
