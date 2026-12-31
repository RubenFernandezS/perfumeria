using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class ResponseClientBackend
    {
        public string? Message { get; set; }
        [Required] public ClientDTO Cliente { get; set; } = new();
    }
}
