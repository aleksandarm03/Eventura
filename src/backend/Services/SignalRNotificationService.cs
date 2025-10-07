using Microsoft.AspNetCore.SignalR;
using Eventura.API.Hubs;
using System.Text.Json;

namespace Eventura.API.Services
{
    public class SignalRNotificationService
    {
        private readonly IHubContext<NotificationHub> _hubContext;

        public SignalRNotificationService(IHubContext<NotificationHub> hubContext)
        {
            _hubContext = hubContext;
        }

        public async Task SendNotificationToUserAsync(string userId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendNotificationToUsersAsync(List<string> userIds, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                data = data
            };

            var tasks = userIds.Select(userId => 
                _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData)
            );

            await Task.WhenAll(tasks);
        }

        public async Task SendEventNotificationAsync(string eventId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                eventId = eventId,
                data = data
            };

            await _hubContext.Clients.All.SendAsync("ReceiveEventNotification", notificationData);
        }

        public async Task SendTicketConfirmationAsync(string userId, string eventTitle, string ticketType, int quantity)
        {
            // Logika za pravilno sklanjanje reči "karta" u zavisnosti od količine
            string kartaText = quantity == 1 ? "kartu" : "karte";
            
            var notificationData = new
            {
                title = "Potvrda o kupovini",
                message = $"Uspešno ste kupili {quantity} {kartaText} za događaj '{eventTitle}'",
                timestamp = DateTime.UtcNow,
                type = "ticket_confirmation",
                eventTitle = eventTitle,
                quantity = quantity
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendEventReminderAsync(string userId, string eventTitle, DateTime eventDate)
        {
            var notificationData = new
            {
                title = "Podsetnik za događaj",
                message = $"Događaj '{eventTitle}' počinje za 1 sat",
                timestamp = DateTime.UtcNow,
                type = "event_reminder",
                eventTitle = eventTitle,
                eventDate = eventDate
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendEventUpdateAsync(string userId, string eventTitle, string updateMessage)
        {
            var notificationData = new
            {
                title = "Ažuriranje događaja",
                message = $"Događaj '{eventTitle}': {updateMessage}",
                timestamp = DateTime.UtcNow,
                type = "event_update",
                eventTitle = eventTitle,
                updateMessage = updateMessage
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendSuccessNotificationAsync(string userId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                type = "success",
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendErrorNotificationAsync(string userId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                type = "error",
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendWarningNotificationAsync(string userId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                type = "warning",
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendInfoNotificationAsync(string userId, string title, string message, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                type = "info",
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }

        public async Task SendCustomNotificationAsync(string userId, string title, string message, string type, object? data = null)
        {
            var notificationData = new
            {
                title = title,
                message = message,
                timestamp = DateTime.UtcNow,
                type = type,
                data = data
            };

            await _hubContext.Clients.Group($"user_{userId}").SendAsync("ReceiveNotification", notificationData);
        }
    }
} 