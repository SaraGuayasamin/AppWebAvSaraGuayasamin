using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MicroserviceSongControllerV5.Models;

// Entidad que se mapea a la tabla existente TBL_SONG
[Table("TBL_SONG")]
public class Song
{
    [Key]
    [Column("ID_SONG")]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)] // IDENTITY(1,1)
    public int IdSong { get; set; }

    [Required, MaxLength(50)]
    [Column("SONG_NAME", TypeName = "varchar(50)")]
    public string SongName { get; set; } = string.Empty;

    [Required, MaxLength(255)]
    [Column("SONG_PATH", TypeName = "varchar(255)")]
    public string SongPath { get; set; } = string.Empty;

    [Column("PLAYS")]
    public int? Plays { get; set; } // NULL permitido
}
