using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data.SqlClient;
using WebApiPoliMusicRestXMLV4.Models;

namespace WebApiPoliMusicRestXMLV4.Repositories
{
    public class SongRepository
    {
        private readonly string connectionString;

        public SongRepository()
        {
            // Retrieve connection string from configuration
            connectionString = ConfigurationManager.ConnectionStrings["BDD_PoliMusicConnectionString"].ConnectionString;
        }

        public IEnumerable<Song> GetSongs()
        {
            List<Song> songs = new List<Song>();
            using (SqlConnection connection = new SqlConnection(connectionString))
            {
                string query = "SELECT [ID_SONG],[SONG_NAME],[SONG_PATH],[PLAYS] FROM [TBL_SONG]";
                using (SqlCommand command = new SqlCommand(query, connection))
                {
                    connection.Open();
                    SqlDataReader reader = command.ExecuteReader();
                    while (reader.Read())
                    {
                        songs.Add(MapSong(reader));
                    }
                    reader.Close();
                }
            }
            return songs;
        }

        public Song GetSongById(int id)
        {
            using (SqlConnection connection = new SqlConnection(connectionString))
            {
                string sql = "SELECT ID_SONG, SONG_NAME, SONG_PATH, PLAYS FROM TBL_SONG WHERE ID_SONG = @Id";
                SqlCommand command = new SqlCommand(sql, connection);
                command.Parameters.AddWithValue("@Id", id);
                connection.Open();
                SqlDataReader reader = command.ExecuteReader();
                if (reader.Read())
                {
                    Song song = MapSong(reader);
                    reader.Close();
                    return song;
                }
                reader.Close();
                return null;
            }
        }

        // Devuelve el ID generado para la nueva canción
        public int AddSong(Song song)
        {
            using (SqlConnection connection = new SqlConnection(connectionString))
            {
                string sql = "INSERT INTO TBL_SONG (SONG_NAME, SONG_PATH, PLAYS) VALUES (@SongName, @SongPath, @Plays); " +
                             "SELECT CAST(SCOPE_IDENTITY() AS INT);";
                SqlCommand command = new SqlCommand(sql, connection);
                command.Parameters.AddWithValue("@SongName", song.Name);
                command.Parameters.AddWithValue("@SongPath", song.Path);
                command.Parameters.AddWithValue("@Plays", song.Plays ?? (object)DBNull.Value);
                connection.Open();
                return (int)command.ExecuteScalar();
            }
        }

        public int UpdateSong(Song song)
        {
            using (SqlConnection connection = new SqlConnection(connectionString))
            {
                string sql = "UPDATE TBL_SONG SET SONG_NAME = @SongName, SONG_PATH = @SongPath, PLAYS = @Plays WHERE ID_SONG = @Id";
                SqlCommand command = new SqlCommand(sql, connection);
                command.Parameters.AddWithValue("@Id", song.Id);
                command.Parameters.AddWithValue("@SongName", song.Name);
                command.Parameters.AddWithValue("@SongPath", song.Path);
                command.Parameters.AddWithValue("@Plays", song.Plays ?? (object)DBNull.Value);
                connection.Open();
                return command.ExecuteNonQuery();
            }
        }

        public int DeleteSong(int id)
        {
            using (SqlConnection connection = new SqlConnection(connectionString))
            {
                string sql = "DELETE FROM TBL_SONG WHERE ID_SONG = @Id";
                SqlCommand command = new SqlCommand(sql, connection);
                command.Parameters.AddWithValue("@Id", id);
                connection.Open();
                return command.ExecuteNonQuery();
            }
        }

        private static Song MapSong(SqlDataReader reader)
        {
            return new Song
            {
                Id = Convert.ToInt32(reader["ID_SONG"]),
                Name = reader["SONG_NAME"].ToString(),
                Path = reader["SONG_PATH"].ToString(),
                Plays = reader["PLAYS"] == DBNull.Value ? null : (int?)Convert.ToInt32(reader["PLAYS"])
            };
        }
    }
}
