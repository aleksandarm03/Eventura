namespace Eventura.API.Services
{
    public interface ITimeService
    {
        DateTime GetCurrentLocalTime();
        DateTime GetCurrentUtcTime();
        DateTime ToUtc(DateTime localTime);
        DateTime ToUtc(string dateString);
        DateTime ToLocal(DateTime utcTime);
        TimeZoneInfo GetTimeZone();
    }

    public class TimeService : ITimeService
    {
        private readonly TimeZoneInfo _timeZone;

        public TimeService()
        {
            _timeZone = TimeZoneInfo.FindSystemTimeZoneById("Central European Standard Time");
        }

        public DateTime GetCurrentLocalTime()
        {
            return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, _timeZone);
        }

        public DateTime GetCurrentUtcTime()
        {
            return DateTime.UtcNow;
        }

        public DateTime ToUtc(DateTime localTime)
        {
            // Ako DateTime već ima Kind=Utc, vratimo ga direktno
            if (localTime.Kind == DateTimeKind.Utc)
            {
                return localTime;
            }
            
            // Ako DateTime nema Kind postavljen, pretpostavljamo da je Local
            if (localTime.Kind == DateTimeKind.Unspecified)
            {
                localTime = DateTime.SpecifyKind(localTime, DateTimeKind.Local);
            }
            
            // Ako je Kind=Local, koristimo TimeZoneInfo.Local umesto _timeZone
            if (localTime.Kind == DateTimeKind.Local)
            {
                return TimeZoneInfo.ConvertTimeToUtc(localTime, TimeZoneInfo.Local);
            }
            
            return TimeZoneInfo.ConvertTimeToUtc(localTime, _timeZone);
        }

        public DateTime ToUtc(string dateString)
        {
            if (string.IsNullOrEmpty(dateString))
            {
                return DateTime.UtcNow;
            }

            // Pokušaj da parsiraš string kao DateTime
            if (DateTime.TryParse(dateString, out var parsedDate))
            {
                // Ako je string u yyyy-mm-dd formatu, pretpostavljamo da je Local
                if (dateString.Contains('-') && !dateString.Contains('T'))
                {
                    // Eksplicitno postavljamo Kind na Local pre konverzije
                    parsedDate = DateTime.SpecifyKind(parsedDate, DateTimeKind.Local);
                }
                else if (parsedDate.Kind == DateTimeKind.Unspecified)
                {
                    // Ako Kind nije postavljen, pretpostavljamo da je Local
                    parsedDate = DateTime.SpecifyKind(parsedDate, DateTimeKind.Local);
                }
                
                return ToUtc(parsedDate);
            }

            // Ako ne može da se parsira, vrati trenutno vreme
            return DateTime.UtcNow;
        }

        public DateTime ToLocal(DateTime utcTime)
        {
            return TimeZoneInfo.ConvertTimeFromUtc(utcTime, _timeZone);
        }

        public TimeZoneInfo GetTimeZone()
        {
            return _timeZone;
        }
    }
}