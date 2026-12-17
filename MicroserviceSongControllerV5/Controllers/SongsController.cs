using MicroserviceSongControllerV5.Models;
using MicroserviceSongControllerV5.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace MicroserviceSongControllerV5.Controllers;

// Controlador REST para canciones: ruta base /api/songs
[ApiController]
[Route("api/[controller]")]
public class SongsController(ISongRepository repository) : ControllerBase
{
    // GET api/songs -> lista todas las canciones
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Song>>> GetAll() =>
        Ok(await repository.GetAllAsync());

    // GET api/songs/5 -> una canción por ID
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Song>> GetById(int id)
    {
        var song = await repository.GetByIdAsync(id);
        return song is null ? NotFound() : Ok(song);
    }

    // POST api/songs -> crea una canción y devuelve 201 con su ubicación
    [HttpPost]
    public async Task<ActionResult<Song>> Create(Song song)
    {
        var created = await repository.CreateAsync(song);
        return CreatedAtAction(nameof(GetById), new { id = created.IdSong }, created);
    }

    // PUT api/songs/5 -> actualiza una canción existente
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, Song song) =>
        await repository.UpdateAsync(id, song) ? NoContent() : NotFound();

    // DELETE api/songs/5 -> elimina una canción
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await repository.DeleteAsync(id) ? NoContent() : NotFound();
}
