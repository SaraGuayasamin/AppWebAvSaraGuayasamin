using MicroserviceSongControllerV5.Data;
using MicroserviceSongControllerV5.Repositories;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ---------- Registro de servicios (inyección de dependencias) ----------

// Habilita los controladores
builder.Services.AddControllers();

// DbContext con SQL Server; la cadena se lee de appsettings.json
builder.Services.AddDbContext<SongDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("PoliMusicSong")));

// Interfaz -> implementación; el controlador la recibe por constructor
builder.Services.AddScoped<ISongRepository, SongRepository>();

// Documentación OpenAPI y Swagger UI
builder.Services.AddOpenApi();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// ---------- Pipeline HTTP ----------
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();      // /openapi/v1.json
    app.UseSwagger();
    app.UseSwaggerUI();    // /swagger
}

app.UseHttpsRedirection();
app.UseAuthorization();

// Mapea las rutas de los controladores
app.MapControllers();

app.Run();
