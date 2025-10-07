using Eventura.API.Enums;

namespace Eventura.API.DTOs
{
    public class NotificationDto
    {
        public string Id { get; set; } = string.Empty;
        public string EventId { get; set; } = string.Empty;
        public string Naziv { get; set; } = string.Empty;
        public NotificationType Tip { get; set; } = NotificationType.COMMON;
        public string Tekst { get; set; } = string.Empty;
        public DateTime DatumSlanja { get; set; }
        public int ReadCount { get; set; } = 0;
    }

    public class CreateNotificationRequest
    {
        public string EventId { get; set; } = string.Empty;
        public string Naziv { get; set; } = string.Empty;
        public string Tip { get; set; } = string.Empty;
        public string Tekst { get; set; } = string.Empty;
    }

    public class UpdateNotificationRequest
    {
        public string Naziv { get; set; } = string.Empty;
        public string Tip { get; set; } = string.Empty;
        public string Tekst { get; set; } = string.Empty;
    }

    public class UserNotificationDto
    {
        public string Id { get; set; } = string.Empty;
        public string EventId { get; set; } = string.Empty;
        public string Naziv { get; set; } = string.Empty;
        public NotificationType Tip { get; set; } = NotificationType.COMMON;
        public string Tekst { get; set; } = string.Empty;
        public DateTime DatumSlanja { get; set; }
        public bool IsRead { get; set; }
        public bool IsDeleted { get; set; }
        public DateTime? ReadAt { get; set; }
        public int ReadCount { get; set; } = 0;
    }

    public class MarkNotificationRequest
    {
        public string UserId { get; set; } = string.Empty;
    }
} 