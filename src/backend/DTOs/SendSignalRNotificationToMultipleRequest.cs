namespace Eventura.API.DTOs
{
    public class SendSignalRNotificationToMultipleRequest
    {
        public List<string> UserIds { get; set; } = new List<string>();
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public object? Data { get; set; }
    }
} 