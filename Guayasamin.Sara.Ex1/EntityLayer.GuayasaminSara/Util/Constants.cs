namespace EntityLayer.GuayasaminSara.Util
{
    public class Constants
    {
        public const string FREQUENCY_DAILY = "Diaria";
        public const string FREQUENCY_WEEKLY = "Semanal";
        public const string FREQUENCY_MONTHLY = "Mensual";
        public static readonly string[] FREQUENCIES = { FREQUENCY_DAILY, FREQUENCY_WEEKLY, FREQUENCY_MONTHLY };

        public const int MAX_HABIT_LENGTH = 100;
        public const int MAX_GOAL_DAYS = 3650;
        public const string DATE_FORMAT = "dd/MM/yyyy";
    }
}
