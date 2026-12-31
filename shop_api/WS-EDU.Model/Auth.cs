using System.ComponentModel.DataAnnotations;

namespace WS_EDU.Model
{
    public class Auth
    {
        [Required, StringLength(100)] public string Email { get; set; } = "";
        [Required, StringLength(100)] public string Pass { get; set; } = "";
    }
}
