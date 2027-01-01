using System.Net.Http.Json;
using Dapper;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using MySqlConnector;
using WS_EDU.Model;
using Xunit;

namespace WS_EDU.Pruebas;

/// <summary>
/// La API completa, en modo demostración, sobre una base propia que se crea al empezar y se borra al terminar.
/// De la conexión configurada solo usa el servidor y el usuario: nunca toca la base que diga.
/// </summary>
public class Tienda : IAsyncLifetime
{
    private readonly MySqlConnectionStringBuilder? _conexion;
    private WebApplicationFactory<Program>? _api;

    public HttpClient Visitante { get; private set; } = null!;
    public HttpClient Cliente { get; private set; } = null!;
    public HttpClient Admin { get; private set; } = null!;

    public Tienda()
    {
        var conexion = new ConfigurationBuilder().AddUserSecrets<Tienda>().AddEnvironmentVariables().Build()
            .GetConnectionString("MySqlConnection");
        if (string.IsNullOrWhiteSpace(conexion)) return;
        _conexion = new MySqlConnectionStringBuilder(conexion)
        {
            Database = $"perfumeria_prueba_{Guid.NewGuid():N}_demo",
            AllowUserVariables = true // Las usa migracion.sql
        };
    }

    public async ValueTask InitializeAsync()
    {
        if (_conexion == null) return;
        await Ejecutar($"CREATE DATABASE {_conexion.Database} CHARACTER SET utf8mb4", sinBase: true);
        foreach (var archivo in new[] { "1-tablas.sql", "2-migracion.sql" })
            await Ejecutar(await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, archivo)));

        // Fuera de Development la API no lee user-secrets: la única conexión que conoce es esta
        _api = new WebApplicationFactory<Program>().WithWebHostBuilder(web => web
            .UseEnvironment("Pruebas")
            .UseSetting("ConnectionStrings:MySqlConnection", _conexion.ConnectionString)
            .UseSetting("Demo:Activo", "true"));
        Visitante = Abrir();
        Cliente = await Entrar(Demo.Cliente);
        Admin = await Entrar(Demo.Admin);
    }

    public async ValueTask DisposeAsync()
    {
        if (_conexion == null) return;
        if (_api != null) await _api.DisposeAsync();
        await Ejecutar($"DROP DATABASE IF EXISTS {_conexion.Database}", sinBase: true);
        GC.SuppressFinalize(this);
    }

    public void Requerir() => Assert.SkipWhen(_conexion == null,
        "Falta ConnectionStrings:MySqlConnection en user-secrets o en las variables de entorno");

    public Task<int> Stock(int idPerfume) => Consultar<int>("SELECT stock FROM perfume WHERE id = @idPerfume", new { idPerfume });

    public Task PonerStock(int idPerfume, int stock) =>
        Ejecutar("UPDATE perfume SET stock = @stock WHERE id = @idPerfume", datos: new { idPerfume, stock });

    public Task<int> Pedidos() => Consultar<int>("SELECT COUNT(*) FROM pedido");

    private async Task<T> Consultar<T>(string sql, object? datos = null)
    {
        await using var db = new MySqlConnection(_conexion!.ConnectionString);
        return (await db.ExecuteScalarAsync<T>(sql, datos))!;
    }

    private async Task Ejecutar(string sql, bool sinBase = false, object? datos = null)
    {
        var conexion = new MySqlConnectionStringBuilder(_conexion!.ConnectionString);
        if (sinBase) conexion.Database = "";
        await using var db = new MySqlConnection(conexion.ConnectionString);
        await db.ExecuteAsync(sql, datos);
    }

    // Con https, como en el servidor: la cookie de sesión no viaja sin él
    private HttpClient Abrir() =>
        _api!.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });

    private async Task<HttpClient> Entrar(string correo)
    {
        var http = Abrir();
        var respuesta = await http.PostAsJsonAsync("/api/Cliente/login", new Auth { Email = correo, Pass = Demo.Clave });
        respuesta.EnsureSuccessStatusCode();
        return http;
    }
}
