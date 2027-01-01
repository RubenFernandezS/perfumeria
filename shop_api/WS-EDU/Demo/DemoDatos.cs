using System.Text.Json;
using WS_EDU.Datas;
using WS_EDU.Model;

namespace WS_EDU
{
    /// <summary>Los datos inventados de la demostración.</summary>
    public static class DemoDatos
    {
        private const int Pedidos = 45;
        private const int DiasHistorial = 60;

        public static DatosDemo Crear(DateTime ahoraUtc)
        {
            var perfumes = Catalogo();
            var direcciones = new List<Address>();
            var clientes = new List<Cliente>();

            // La cédula es el identificador. Teléfonos imposibles: en Costa Rica ninguno empieza por 1
            void Agregar(string nombre, string apellido, string email, string rol,
                string codigoPostal, string provincia, string canton, string distrito)
            {
                var n = clientes.Count + 1;
                direcciones.Add(new Address
                {
                    IdAddress = n, CodigoPostal = codigoPostal, Provincia = provincia, Canton = canton,
                    Distrito = distrito, Detalles = $"Dirección de ejemplo, casa {n}", Estado = "Activo"
                });
                clientes.Add(new Cliente
                {
                    Idcliente = 100000000 + n, Nombre = nombre, Apellido = apellido, Email = email,
                    Telefono = $"1000-{n:0000}", IdAddress = n, Estado = Cliente.Activo, Rol = rol
                });
            }

            // Las dos primeras son las cuentas de acceso. Las demás quedan sin contraseña: nadie entra con ellas
            Agregar("Carlos", "Vega", Demo.Admin, Cliente.RolAdmin, "10101", "San José", "Central", "Carmen");
            Agregar("Ana", "Mora", Demo.Cliente, Cliente.RolCliente, "40101", "Heredia", "Central", "Heredia");
            Agregar("María", "Rojas", "maria.rojas@example.com", Cliente.RolCliente, "10203", "San José", "Escazú", "San Rafael");
            Agregar("José", "Campos", "jose.campos@example.com", Cliente.RolCliente, "30101", "Cartago", "Central", "Oriental");
            Agregar("Laura", "Solís", "laura.solis@example.com", Cliente.RolCliente, "20101", "Alajuela", "Central", "Alajuela");
            Agregar("Diego", "Araya", "diego.araya@example.com", Cliente.RolCliente, "50101", "Guanacaste", "Liberia", "Liberia");
            Agregar("Sofía", "Chaves", "sofia.chaves@example.com", Cliente.RolCliente, "60101", "Puntarenas", "Central", "Puntarenas");
            Agregar("Andrés", "Quesada", "andres.quesada@example.com", Cliente.RolCliente, "70101", "Limón", "Central", "Limón");
            Agregar("Valeria", "Monge", "valeria.monge@example.com", Cliente.RolCliente, "11501", "San José", "Montes De Oca", "San Pedro");
            Agregar("Esteban", "Castro", "esteban.castro@example.com", Cliente.RolCliente, "11801", "San José", "Curridabat", "Curridabat");
            Agregar("Daniela", "Salas", "daniela.salas@example.com", Cliente.RolCliente, "40701", "Heredia", "Belén", "San Antonio");
            Agregar("Marco", "Ulate", "marco.ulate@example.com", Cliente.RolCliente, "20201", "Alajuela", "San Ramón", "San Ramón");

            return new DatosDemo(perfumes, direcciones, clientes, Historial(perfumes, clientes, ahoraUtc));
        }

        /// <summary>Con los identificadores fijos: los carritos guardados en el navegador siguen valiendo.</summary>
        private static List<Perfume> Catalogo()
        {
            using var archivo = typeof(DemoDatos).Assembly.GetManifestResourceStream("catalogo.json")!;
            return JsonSerializer.Deserialize<List<Perfume>>(archivo, JsonSerializerOptions.Web)!;
        }

        private static List<Pedido> Historial(List<Perfume> perfumes, List<Cliente> clientes, DateTime ahoraUtc)
        {
            var azar = new Random(20); // Siempre el mismo historial, con fechas al día
            var hoy = ahoraUtc.AddHours(-6).Date; // Costa Rica no cambia de hora
            var compradores = clientes.Where(c => c.Rol == Cliente.RolCliente).ToArray();

            // Días de antigüedad: unos fijos para que siempre haya de hoy y de ayer. Del más viejo al más nuevo
            var antiguedades = new[] { 0, 0, 1, 1 }
                .Concat(Enumerable.Range(0, Pedidos - 4).Select(_ => azar.Next(2, DiasHistorial)))
                .OrderByDescending(dias => dias).ToList();

            var pedidos = new List<Pedido>();
            var idConcepto = 0;
            foreach (var dias in antiguedades)
            {
                var idFactura = pedidos.Count + 1;
                var conceptos = azar.GetItems(perfumes.ToArray(), azar.Next(1, 4)).Distinct().OrderBy(p => p.Id)
                    .Select(p =>
                    {
                        var cantidad = azar.Next(1, 3);
                        return new Concepto
                        {
                            IdConcepto = ++idConcepto, Idfactura = idFactura, Cantidad = cantidad,
                            PrecioUnitario = p.PrecioVenta, Subtotal = p.PrecioVenta * cantidad,
                            IdPerfume = p.Id, Estado = "Activo", Iva = p.Iva
                        };
                    }).ToList();

                pedidos.Add(new Pedido
                {
                    IdFactura = idFactura,
                    IdCliente = compradores[azar.Next(compradores.Length)].Idcliente,
                    Fecha = hoy.AddDays(-dias),
                    Total = conceptos.Sum(c => c.Subtotal),
                    Estado = dias > 4 ? Pedido.Enviado : Pedido.Pendiente,
                    LstConceptos = conceptos
                });
            }
            foreach (var id in new[] { 13, 24, 35 }) pedidos[id - 1].Estado = Pedido.Cancelado;
            // Quien entra como cliente encuentra así al menos un pedido de cada estado
            var cliente = clientes.First(c => c.Email == Demo.Cliente).Idcliente;
            pedidos.First(p => p.Estado == Pedido.Pendiente).IdCliente = cliente;
            pedidos.First(p => p.Estado == Pedido.Cancelado).IdCliente = cliente;
            return pedidos;
        }
    }
}
