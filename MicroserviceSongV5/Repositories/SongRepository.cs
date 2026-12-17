using MicroserviceSongV5.Data;
using MicroserviceSongV5.Models;
using Microsoft.EntityFrameworkCore;

namespace MicroserviceSongV5.Repositories;

// Contrato del repositorio: separa el acceso a datos de los endpoints
public interface ISongRepository
{
    Task<List<Song>> GetAllAsync();
    Task<Song?> GetByIdAsync(int id);
    Task<Song> CreateAsync(Song song);
    Task<bool> UpdateAsync(int id, Song song);
    Task<bool> DeleteAsync(int id);
}

// Implementación con EF Core; el DbContext llega por inyección de dependencias
public class SongRepository(SongDbContext db) : ISongRepository
{
    public Task<List<Song>> GetAllAsync() =>
        db.Songs.AsNoTracking().ToListAsync();

    public Task<Song?> GetByIdAsync(int id) =>
        db.Songs.AsNoTracking().FirstOrDefaultAsync(s => s.IdSong == id);

    public async Task<Song> CreateAsync(Song song)
    {
        song.IdSong = 0; // el ID lo genera SQL Server (IDENTITY)
        db.Songs.Add(song);
        await db.SaveChangesAsync();
        return song;
    }

    public async Task<bool> UpdateAsync(int id, Song song)
    {
        var existing = await db.Songs.FindAsync(id);
        if (existing is null) return false;

        existing.SongName = song.SongName;
        existing.SongPath = song.SongPath;
        existing.Plays = song.Plays;
        await db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var existing = await db.Songs.FindAsync(id);
        if (existing is null) return false;

        db.Songs.Remove(existing);
        await db.SaveChangesAsync();
        return true;
    }
}
