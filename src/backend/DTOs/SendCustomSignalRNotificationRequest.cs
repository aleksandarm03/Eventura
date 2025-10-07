namespace Eventura.API.DTOs
{
    public class SendCustomSignalRNotificationRequest
    {
        public string UserId { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public object? Data { get; set; }
    }
} 