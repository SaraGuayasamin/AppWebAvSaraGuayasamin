using MicroserviceSongControllerV5.Models;

namespace MicroserviceSongControllerV5.Repositories;

// Contrato del repositorio: el controlador depende de esta interfaz, no de la implementación
public interface ISongRepository
{
    Task<List<Song>> GetAllAsync();
    Task<Song?> GetByIdAsync(int id);
    Task<Song> CreateAsync(Song song);
    Task<bool> UpdateAsync(int id, Song song);
    Task<bool> DeleteAsync(int id);
}
