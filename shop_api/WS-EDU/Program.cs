using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.FileProviders;
using WS_EDU;
using WS_EDU.Datas;
using WS_EDU.Model;

// clave-admin no debe llegar a la configuración como argumento
var esClaveAdmin = args.Length == 2 && args[0] == "clave-admin";
var builder = WebApplication.CreateBuilder(esClaveAdmin ? Array.Empty<string>() : args);

// Las claves llegan por variables de entorno (servidor) o por user-secrets (desarrollo)
var conexion = builder.Configuration.GetConnectionString("MySqlConnection");
if (string.IsNullOrWhiteSpace(conexion))
    throw new InvalidOperationException(
        "Falta ConnectionStrings:MySqlConnection. En el servidor va en /etc/perfumeria-api.env; en desarrollo, en user-secrets.");
// En la demostración siempre se usa una base terminada en _demo: el reinicio nunca toca la real
var demo = Demo.Activo(builder.Configuration);
if (demo) conexion = Demo.Conexion(conexion);
var mysql = new MySQLConfiguration(conexion);

if (esClaveAdmin)
    return await Claves.CambiarAdmin(args[1], new ClienteRepository(mysql));

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddSingleton(mysql);
var fotos = builder.Configuration.GetSection("Fotos").Get<FotosOpciones>() ?? new FotosOpciones();
if (!string.IsNullOrWhiteSpace(fotos.Carpeta))
    fotos.Carpeta = Path.GetFullPath(fotos.Carpeta, builder.Environment.ContentRootPath);
builder.Services.AddSingleton(fotos);
builder.Services.AddScoped<IPerfumeRepository, PerfumeRepository>();
builder.Services.AddScoped<IPedidoRepository, PedidoRepository>();
builder.Services.AddScoped<IClienteRepository, ClienteRepository>();
builder.Services.AddScoped<IImagenStorage, ImagenStorage>();
if (demo)
{
    builder.Services.AddSingleton<DemoRepository>();
    builder.Services.AddHostedService<DemoReinicio>();
}

// En producción la página y la API comparten dominio: CORS solo hace falta para ng serve
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

// Llaves que cifran la cookie. Deben sobrevivir a un reinicio o se cerrarían todas las sesiones
var rutaLlaves = builder.Configuration["DataProtection:Ruta"];
if (!string.IsNullOrWhiteSpace(rutaLlaves))
    builder.Services.AddDataProtection().SetApplicationName("perfumeria-api")
        .PersistKeysToFileSystem(new DirectoryInfo(rutaLlaves));

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
{
    o.Cookie.Name = "perfumeria";
    o.Cookie.HttpOnly = true; // JavaScript no puede leerla
    o.Cookie.SameSite = SameSiteMode.Strict; // otros sitios no pueden usarla
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.Cookie.Path = builder.Configuration["Cookie:Ruta"] ?? "/";
    o.ExpireTimeSpan = TimeSpan.FromHours(2);
    o.SlidingExpiration = true;
    // Es una API: responde 401 o 403 en lugar de redirigir
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
    // Cuenta desactivada, rol cambiado o contraseña nueva: la sesión deja de valer enseguida
    o.Events.OnValidatePrincipal = async c =>
    {
        var clientes = c.HttpContext.RequestServices.GetRequiredService<IClienteRepository>();
        var cliente = int.TryParse(c.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? await clientes.GetDetails(id) : null;
        if (cliente == null || cliente.Estado != Cliente.Activo
            || !c.Principal!.IsInRole(cliente.Rol)
            || c.Principal!.FindFirstValue("sello") != Claves.Sello(cliente.Contrasenia))
            c.RejectPrincipal();
    };
});
builder.Services.AddAuthorization();

// nginx está en la misma máquina y dice cuál es la IP real
builder.Services.Configure<ForwardedHeadersOptions>(o =>
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

// Freno a quien prueba contraseñas o crea cuentas en serie
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.OnRejected = async (c, ct) =>
        await c.HttpContext.Response.WriteAsJsonAsync(new Aviso("Demasiados intentos. Espere un minuto."), ct);
    o.AddPolicy("acceso", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler(e => e.Run(async http =>
{
    // Las reglas del negocio se explican; cualquier otro error queda solo en el registro
    var regla = http.Features.Get<IExceptionHandlerFeature>()?.Error as ReglaException;
    http.Response.StatusCode = regla != null ? StatusCodes.Status400BadRequest : StatusCodes.Status500InternalServerError;
    await http.Response.WriteAsJsonAsync(new Aviso(regla?.Message ?? "Error interno del servidor"));
}));

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors();
    // En producción las fotos las sirve nginx
    if (!string.IsNullOrWhiteSpace(fotos.Carpeta))
    {
        Directory.CreateDirectory(fotos.Carpeta);
        app.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = new PhysicalFileProvider(fotos.Carpeta),
            RequestPath = "/perfumeria-fotos"
        });
    }
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
return 0;
