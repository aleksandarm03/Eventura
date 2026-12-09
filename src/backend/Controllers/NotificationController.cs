using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;
using Eventura.API.Enums;
using Microsoft.AspNetCore.Authorization;
using MongoDB.Driver;
using MongoDB.Bson;  

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificationController : ControllerBase
    {
        private readonly NotificationService _notificationService;
        private readonly SignalRNotificationService _signalRNotificationService;
        private IMongoDatabase Db => HttpContext.RequestServices.GetRequiredService<IMongoDatabase>();

        public NotificationController(
            NotificationService notificationService, 
            SignalRNotificationService signalRNotificationService)
        {
            _notificationService = notificationService;
            _signalRNotificationService = signalRNotificationService;
        }

        [HttpGet]
        [Authorize(Roles = Access.Admin)]
        public async Task<ActionResult<List<NotificationDto>>> GetAll() =>
            Ok(await _notificationService.GetAllAsync());

        [HttpGet("{id:length(24)}")]
        public async Task<ActionResult<NotificationDto>> GetById(string id)
        {
            var notification = await _notificationService.GetByIdAsync(id);
            if (notification == null)
                return NotFound();
            return Ok(notification);
        }

        [HttpGet("event/{eventId}")]
        public async Task<ActionResult<List<NotificationDto>>> GetByEventId(string eventId)
        {
            var notifications = await _notificationService.GetByEventIdAsync(eventId);
            return Ok(notifications);
        }

[HttpGet("user-notifications/{userId}")]
[SelfOnly("userId")]
public async Task<ActionResult<List<UserNotificationDto>>> GetUserNotifications(string userId)
{
    Console.WriteLine($"Stigao zahtev za user notifications za userId: {userId}");

    try
    {
        var notifications = await _notificationService.GetNotificationsForUserTickets(userId);
        return Ok(notifications);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Greška pri dohvatanju notifikacija: {ex.Message}");
        return StatusCode(500, "Greška pri dohvatanju notifikacija");
    }
}



        [HttpPost]
        [Authorize]
        public async Task<ActionResult> Create([FromBody] CreateNotificationRequest request)
        {
            if (!await Access.OwnsEventAsync(Db, User, request.EventId))
                return Access.Forbidden();

            if (string.IsNullOrEmpty(request.EventId) || 
                string.IsNullOrEmpty(request.Naziv) || 
                string.IsNullOrEmpty(request.Tekst))
            {
                return BadRequest("Sva polja su obavezna.");
            }

            if (!Enum.TryParse<NotificationType>(request.Tip, out var notificationType))
            {
                return BadRequest("Neispravan tip notifikacije. Dozvoljeni tipovi su: COMMON, IMPORTANT");
            }

            var notificationDto = new NotificationDto
            {
                EventId = request.EventId,
                Naziv = request.Naziv,
                Tip = notificationType,
                Tekst = request.Tekst
            };

            await _notificationService.CreateAsync(notificationDto);
            return Created($"/api/Notification", notificationDto);
        }

        [HttpPost("create")]
        [Authorize]
        public async Task<ActionResult> CreateFromForm([FromBody] CreateNotificationRequest request)
        {
            if (!await Access.OwnsEventAsync(Db, User, request.EventId))
                return Access.Forbidden();

            if (string.IsNullOrEmpty(request.EventId) || 
                string.IsNullOrEmpty(request.Naziv) || 
                string.IsNullOrEmpty(request.Tekst))
            {
                return BadRequest("Sva polja su obavezna.");
            }

            if (!Enum.TryParse<NotificationType>(request.Tip, out var notificationType))
            {
                return BadRequest("Neispravan tip notifikacije. Dozvoljeni tipovi su: COMMON, IMPORTANT");
            }

            var notificationDto = new NotificationDto
            {
                EventId = request.EventId,
                Naziv = request.Naziv,
                Tip = notificationType,
                Tekst = request.Tekst
            };

            await _notificationService.CreateAsync(notificationDto);
            return Created($"/api/Notification", notificationDto);
        }

       

        // Novi endpoint za SignalR notifikacije
        [HttpPost("send-signalr")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendSignalRNotification([FromBody] SendSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message");
            }

            await _signalRNotificationService.SendNotificationToUserAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "SignalR notifikacija poslata." });
        }

        // Endpoint za slanje notifikacije više korisnika
        [HttpPost("send-signalr-multiple")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendSignalRNotificationToMultiple([FromBody] SendSignalRNotificationToMultipleRequest request)
        {
            if (request == null || request.UserIds == null || !request.UserIds.Any() || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserIds, Title, Message");
            }

            await _signalRNotificationService.SendNotificationToUsersAsync(
                request.UserIds,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "SignalR notifikacije poslate." });
        }

        // Novi endpoint-i za različite tipove notifikacija
        [HttpPost("send-success")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendSuccessNotification([FromBody] SendSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message");
            }

            await _signalRNotificationService.SendSuccessNotificationAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "Success notifikacija poslata." });
        }

        [HttpPost("send-error")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendErrorNotification([FromBody] SendSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message");
            }

            await _signalRNotificationService.SendErrorNotificationAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "Error notifikacija poslata." });
        }

        [HttpPost("send-warning")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendWarningNotification([FromBody] SendSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message");
            }

            await _signalRNotificationService.SendWarningNotificationAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "Warning notifikacija poslata." });
        }

        [HttpPost("send-info")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendInfoNotification([FromBody] SendSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message");
            }

            await _signalRNotificationService.SendInfoNotificationAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Data
            );
            return Ok(new { message = "Info notifikacija poslata." });
        }

        [HttpPost("send-custom")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendCustomNotification([FromBody] SendCustomSignalRNotificationRequest request)
        {
            if (request == null || string.IsNullOrEmpty(request.UserId) || 
                string.IsNullOrEmpty(request.Title) || string.IsNullOrEmpty(request.Message) ||
                string.IsNullOrEmpty(request.Type))
            {
                return BadRequest("Nedostaju obavezni podaci: UserId, Title, Message, Type");
            }

            await _signalRNotificationService.SendCustomNotificationAsync(
                request.UserId,
                request.Title,
                request.Message,
                request.Type,
                request.Data
            );
            return Ok(new { message = "Custom notifikacija poslata." });
        }

        [HttpPut("{id:length(24)}")]
        [Authorize]
        public async Task<IActionResult> Update(string id, [FromBody] UpdateNotificationRequest request)
        {
            var existing = await _notificationService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();
            if (!await Access.OwnsEventAsync(Db, User, existing.EventId))
                return Access.Forbidden();

            if (string.IsNullOrEmpty(request.Naziv) || string.IsNullOrEmpty(request.Tekst))
            {
                return BadRequest("Naslov i tekst su obavezni.");
            }

            if (!Enum.TryParse<NotificationType>(request.Tip, out var notificationType))
            {
                return BadRequest("Neispravan tip notifikacije. Dozvoljeni tipovi su: COMMON, IMPORTANT");
            }

            var updates = new Dictionary<string, object>
            {
                ["naziv"] = request.Naziv,
                ["tip"] = notificationType,
                ["tekst"] = request.Tekst
            };

            var result = await _notificationService.PartialUpdateAsync(id, updates);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpPatch("{id:length(24)}")]
        [Authorize]
        public async Task<IActionResult> PartialUpdate(string id, [FromBody] Dictionary<string, object> updates)
        {
            var existing = await _notificationService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();
            if (!await Access.OwnsEventAsync(Db, User, existing.EventId))
                return Access.Forbidden();

            var result = await _notificationService.PartialUpdateAsync(id, updates);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpPatch("{id:length(24)}/update-form")]
        [Authorize]
        public async Task<IActionResult> PartialUpdateFromFormData(string id, [FromBody] Dictionary<string, object> formData)
        {
            var existing = await _notificationService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();
            if (!await Access.OwnsEventAsync(Db, User, existing.EventId))
                return Access.Forbidden();

            if (!formData.ContainsKey("naziv") || !formData.ContainsKey("tekst") || !formData.ContainsKey("tip"))
            {
                return BadRequest("Sva polja su obavezna: naziv, tip, tekst");
            }

            var naziv = formData["naziv"]?.ToString() ?? "";
            var tekst = formData["tekst"]?.ToString() ?? "";
            var tipString = formData["tip"]?.ToString() ?? "";

            if (string.IsNullOrEmpty(naziv) || string.IsNullOrEmpty(tekst))
            {
                return BadRequest("Naslov i tekst su obavezni.");
            }

            if (!Enum.TryParse<NotificationType>(tipString, out var notificationType))
            {
                return BadRequest("Neispravan tip notifikacije. Dozvoljeni tipovi su: COMMON, IMPORTANT");
            }

            var updates = new Dictionary<string, object>
            {
                ["naziv"] = naziv,
                ["tip"] = notificationType,
                ["tekst"] = tekst
            };

            var result = await _notificationService.PartialUpdateAsync(id, updates);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpDelete("{id:length(24)}")]
        [Authorize]
        public async Task<IActionResult> Delete(string id)
        {
            var existing = await _notificationService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();
            if (!await Access.OwnsEventAsync(Db, User, existing.EventId))
                return Access.Forbidden();

            var success = await _notificationService.DeleteAsync(id);
            return success ? NoContent() : NotFound();
        }

        // Novi endpoint za označavanje notifikacije kao pročitanu
        [HttpPatch("{id:length(24)}/mark-read")]
        [Authorize]
        public async Task<IActionResult> MarkAsRead(string id, [FromBody] MarkNotificationRequest request)
        {
            request.UserId = User.UserId();
            if (string.IsNullOrEmpty(request.UserId))
            {
                return BadRequest("UserId je obavezan.");
            }

            var success = await _notificationService.MarkNotificationAsReadAsync(id, request.UserId);
            return success ? NoContent() : NotFound();
        }

        // Novi endpoint za označavanje notifikacije kao obrisanu
        [HttpPatch("{id:length(24)}/mark-deleted")]
        [Authorize]
        public async Task<IActionResult> MarkAsDeleted(string id, [FromBody] MarkNotificationRequest request)
        {
            request.UserId = User.UserId();
            if (string.IsNullOrEmpty(request.UserId))
            {
                return BadRequest("UserId je obavezan.");
            }

            var success = await _notificationService.MarkNotificationAsDeletedAsync(id, request.UserId);
            return success ? NoContent() : NotFound();
        }

        // Novi endpoint za označavanje notifikacije kao nepročitanu
        [HttpPatch("{id:length(24)}/mark-unread")]
        [Authorize]
        public async Task<IActionResult> MarkAsUnread(string id, [FromBody] MarkNotificationRequest request)
        {
            request.UserId = User.UserId();
            if (string.IsNullOrEmpty(request.UserId))
            {
                return BadRequest("UserId je obavezan.");
            }

            var success = await _notificationService.MarkNotificationAsUnreadAsync(id, request.UserId);
            return success ? NoContent() : NotFound();
        }

        // Novi endpoint za dobijanje broja pročitanih notifikacija
        [HttpGet("{id:length(24)}/read-count")]
        [Authorize]
        public async Task<IActionResult> GetReadCount(string id)
        {
            try
            {
                var notification = await _notificationService.GetByIdAsync(id);
                if (notification == null)
                    return NotFound();

                return Ok(new { readCount = notification.ReadCount });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Greška pri dohvatanju broja pročitanih: {ex.Message}");
            }
        }
    }
}
