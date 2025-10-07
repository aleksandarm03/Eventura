namespace Eventura.API.DTOs
{
    public class RatingDto
    {
        public string UserId { get; set; } = string.Empty;
        public int Value { get; set; }
        public DateTime Date { get; set; } = DateTime.UtcNow;
    }
} 