using MicroserviceSongV5.Data;
using MicroserviceSongV5.Models;
using MicroserviceSongV5.Repositories;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ---------- Registro de servicios (inyección de dependencias) ----------

// DbContext con SQL Server; la cadena se lee de appsettings.json
builder.Services.AddDbContext<SongDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("PoliMusicSong")));

// Repositorio con ciclo de vida Scoped (uno por petición HTTP)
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

// ---------- Endpoints Minimal API ----------
var songs = app.MapGroup("/api/songs").WithTags("Songs");

// READ: todas las canciones
songs.MapGet("/", async (ISongRepository repo) =>
    Results.Ok(await repo.GetAllAsync()));

// READ: una canción por ID
songs.MapGet("/{id:int}", async (int id, ISongRepository repo) =>
    await repo.GetByIdAsync(id) is Song song ? Results.Ok(song) : Results.NotFound());

// CREATE
songs.MapPost("/", async (Song song, ISongRepository repo) =>
{
    var created = await repo.CreateAsync(song);
    return Results.Created($"/api/songs/{created.IdSong}", created);
});

// UPDATE
songs.MapPut("/{id:int}", async (int id, Song song, ISongRepository repo) =>
    await repo.UpdateAsync(id, song) ? Results.NoContent() : Results.NotFound());

// DELETE
songs.MapDelete("/{id:int}", async (int id, ISongRepository repo) =>
    await repo.DeleteAsync(id) ? Results.NoContent() : Results.NotFound());

app.Run();
