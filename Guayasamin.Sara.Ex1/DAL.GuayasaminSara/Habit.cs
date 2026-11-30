using System;
using System.Data;
using System.Data.SqlClient;

namespace DAL.GuayasaminSara
{
    public class Habit
    {
        private string strConnectionString;
        public Habit(string strConnString)
        {
            strConnectionString = strConnString;
        }

        public DataTable Read()
        {
            DataTable dtHabit = new DataTable();
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand("SELECT [ID_HABITO], [HABITO], [FRECUENCIA], [META_DIAS], [FECHA_INICIO], " +
                    "DATEADD(DAY, [META_DIAS], [FECHA_INICIO]) AS [FECHA_META], [ACTIVO] " +
                    "FROM [TBL_HABITO] ORDER BY [ACTIVO] DESC, [FECHA_INICIO] DESC", con))
                {
                    using (SqlDataAdapter sda = new SqlDataAdapter(cmd))
                    {
                        sda.Fill(dtHabit);
                        return dtHabit;
                    }
                }
            }
        }

        public DataTable GetHabitById(int idHabit)
        {
            DataTable dtHabit = new DataTable();
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand("SELECT [ID_HABITO], [HABITO], [FRECUENCIA], [META_DIAS], [FECHA_INICIO], [ACTIVO] " +
                    "FROM [TBL_HABITO] WHERE [ID_HABITO] = @ID_HABITO", con))
                {
                    cmd.Parameters.AddWithValue("@ID_HABITO", idHabit);
                    using (SqlDataAdapter sda = new SqlDataAdapter(cmd))
                    {
                        sda.Fill(dtHabit);
                        return dtHabit;
                    }
                }
            }
        }

        public int CheckExistHabit(string habitName, int idHabitExcluded)
        {
            object returnValue;
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand())
                {
                    cmd.CommandText = "SELECT [ID_HABITO] FROM [TBL_HABITO] WHERE [HABITO] = @HABITO AND [ID_HABITO] <> @ID_HABITO";
                    cmd.Parameters.AddWithValue("@HABITO", habitName);
                    cmd.Parameters.AddWithValue("@ID_HABITO", idHabitExcluded);
                    cmd.Connection = con;
                    con.Open();
                    returnValue = cmd.ExecuteScalar();
                    return (returnValue == null) ? 0 : (int)returnValue;
                }
            }
        }

        public int Save(EntityLayer.GuayasaminSara.Habit habit)
        {
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand())
                {
                    cmd.CommandText = "INSERT INTO [TBL_HABITO]([HABITO], [FRECUENCIA], [META_DIAS], [FECHA_INICIO], [ACTIVO]) " +
                        "VALUES(@HABITO, @FRECUENCIA, @META_DIAS, @FECHA_INICIO, @ACTIVO)";
                    cmd.Parameters.AddWithValue("@HABITO", habit.HabitName);
                    cmd.Parameters.AddWithValue("@FRECUENCIA", habit.Frequency);
                    cmd.Parameters.AddWithValue("@META_DIAS", habit.GoalDays);
                    cmd.Parameters.AddWithValue("@FECHA_INICIO", habit.StartDate);
                    cmd.Parameters.AddWithValue("@ACTIVO", habit.Active);
                    cmd.Connection = con;
                    con.Open();
                    return cmd.ExecuteNonQuery();
                }
            }
        }

        public int Update(EntityLayer.GuayasaminSara.Habit habit)
        {
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand())
                {
                    cmd.CommandText = "UPDATE [TBL_HABITO] SET " +
                        "[HABITO] = @HABITO, " +
                        "[FRECUENCIA] = @FRECUENCIA, " +
                        "[META_DIAS] = @META_DIAS, " +
                        "[FECHA_INICIO] = @FECHA_INICIO, " +
                        "[ACTIVO] = @ACTIVO " +
                        "WHERE [ID_HABITO] = @ID_HABITO";
                    cmd.Parameters.AddWithValue("@ID_HABITO", habit.ID);
                    cmd.Parameters.AddWithValue("@HABITO", habit.HabitName);
                    cmd.Parameters.AddWithValue("@FRECUENCIA", habit.Frequency);
                    cmd.Parameters.AddWithValue("@META_DIAS", habit.GoalDays);
                    cmd.Parameters.AddWithValue("@FECHA_INICIO", habit.StartDate);
                    cmd.Parameters.AddWithValue("@ACTIVO", habit.Active);
                    cmd.Connection = con;
                    con.Open();
                    return cmd.ExecuteNonQuery();
                }
            }
        }

        public int Delete(int idHabit)
        {
            using (SqlConnection con = new SqlConnection(strConnectionString))
            {
                using (SqlCommand cmd = new SqlCommand())
                {
                    cmd.CommandText = "DELETE [TBL_HABITO] WHERE [ID_HABITO] = @ID_HABITO";
                    cmd.Parameters.AddWithValue("@ID_HABITO", idHabit);
                    cmd.Connection = con;
                    con.Open();
                    return cmd.ExecuteNonQuery();
                }
            }
        }
    }
}
