using System;

namespace EntityLayer.GuayasaminSara
{
    public class Habit
    {
        public Habit()
        {
        }
        public Habit(int id, string habitName, string frequency, int goalDays, DateTime startDate, bool active)
        {
            ID = id;
            HabitName = habitName;
            Frequency = frequency;
            GoalDays = goalDays;
            StartDate = startDate;
            Active = active;
        }
        public int ID { get; set; }
        public string HabitName { get; set; }
        public string Frequency { get; set; }
        public int GoalDays { get; set; }
        public DateTime StartDate { get; set; }
        public bool Active { get; set; }
    }
}
