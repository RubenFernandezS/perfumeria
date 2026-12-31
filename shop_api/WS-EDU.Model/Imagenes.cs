using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace WS_EDU.Model
{
    public class Imagenes
    {
        public int Id { get; set; }
        public int PerfumeId { get; set; }
        public string Ruta { get; set; } = string.Empty;
        public string Estado { get; set; } = "Activo";
    }
}
