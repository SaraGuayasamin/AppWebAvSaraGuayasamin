using System;
using System.Data;
using EntityLayer.GuayasaminSara.Util;

namespace BLL.GuayasaminSara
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
            return new DAL.GuayasaminSara.Habit(strConnectionString).Read();
        }
        public EntityLayer.GuayasaminSara.Habit GetHabitById(int idHabit)
        {
            DataTable dtHabit = new DAL.GuayasaminSara.Habit(strConnectionString).GetHabitById(idHabit);
            if (dtHabit.Rows.Count == 0)
            {
                return null;
            }
            DataRow row = dtHabit.Rows[0];
            return new EntityLayer.GuayasaminSara.Habit(
                Convert.ToInt32(row["ID_HABITO"]),
                row["HABITO"].ToString(),
                row["FRECUENCIA"].ToString(),
                Convert.ToInt32(row["META_DIAS"]),
                Convert.ToDateTime(row["FECHA_INICIO"]),
                Convert.ToBoolean(row["ACTIVO"]));
        }
        public int Save(EntityLayer.GuayasaminSara.Habit habit)
        {
            return new DAL.GuayasaminSara.Habit(strConnectionString).Save(habit);
        }
        public int Update(EntityLayer.GuayasaminSara.Habit habit)
        {
            return new DAL.GuayasaminSara.Habit(strConnectionString).Update(habit);
        }
        public int Delete(int idHabit)
        {
            return new DAL.GuayasaminSara.Habit(strConnectionString).Delete(idHabit);
        }
        public int CheckExistHabit(string habitName, int idHabitExcluded)
        {
            return new DAL.GuayasaminSara.Habit(strConnectionString).CheckExistHabit(habitName, idHabitExcluded);
        }
        public string ValidationsRequired(EntityLayer.GuayasaminSara.Habit habit)
        {
            if (habit.HabitName == null || habit.HabitName.Trim() == string.Empty)
            {
                return "El hábito es obligatorio.";
            }
            if (habit.HabitName.Length > Constants.MAX_HABIT_LENGTH)
            {
                return "El hábito no puede tener más de " + Constants.MAX_HABIT_LENGTH + " caracteres.";
            }
            if (Array.IndexOf(Constants.FREQUENCIES, habit.Frequency) < 0)
            {
                return "Seleccione una frecuencia válida.";
            }
            if (habit.GoalDays < 1 || habit.GoalDays > Constants.MAX_GOAL_DAYS)
            {
                return "La meta debe estar entre 1 y " + Constants.MAX_GOAL_DAYS + " días.";
            }
            if (habit.StartDate.Year < 2000)
            {
                return "La fecha de inicio no es válida.";
            }
            return string.Empty;
        }
        public string ValidationsDuplicated(EntityLayer.GuayasaminSara.Habit habit)
        {
            if (CheckExistHabit(habit.HabitName, habit.ID) != 0)
            {
                return "Ese hábito ya está registrado.";
            }
            return string.Empty;
        }
    }
}
