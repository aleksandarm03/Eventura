using Microsoft.AspNetCore.Authorization;
using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using System.Threading.Tasks;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ContactController : ControllerBase
    {
        private readonly GmailService _gmailService;

        public ContactController(GmailService gmailService)
        {
            _gmailService = gmailService;
        }

        public class ContactRequest
        {
            public string Name { get; set; }
            public string Email { get; set; }
            public string Subject { get; set; }
            public string Message { get; set; }
        }

        [HttpPost("send")]
        [AllowAnonymous]
        public async Task<IActionResult> Send([FromBody] ContactRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Message))
            {
                return BadRequest("Sva polja su obavezna.");
            }

            try
            {
                var emailAddress = new System.Net.Mail.MailAddress(request.Email);
            }
            catch
            {
                return BadRequest("Email adresa nije validna.");
            }

            try
            {
                await _gmailService.SendEmailAsync(request.Subject ?? "Poruka sa sajta", request.Message, request.Name, request.Email);
                return Ok(new { success = true, message = "Poruka je uspešno poslata." });
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Došlo je do greške prilikom slanja mejla.", error = ex.Message });
            }
        }

        public class WelcomeEmailRequest
        {
            public string Email { get; set; }
            public string UserName { get; set; }
        }

        [HttpPost("welcome")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendWelcomeEmail([FromBody] WelcomeEmailRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.UserName))
            {
                return BadRequest("Email i korisničko ime su obavezni.");
            }

            try
            {
                var emailAddress = new System.Net.Mail.MailAddress(request.Email);
            }
            catch
            {
                return BadRequest("Email adresa nije validna.");
            }

            try
            {
                await _gmailService.SendWelcomeEmailAsync(request.Email, request.UserName);
                return Ok(new { success = true, message = "Welcome email je uspešno poslat." });
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Došlo je do greške prilikom slanja welcome email-a.", error = ex.Message });
            }
        }

        public class EventConfirmationRequest
        {
            public string Email { get; set; }
            public string UserName { get; set; }
            public string EventName { get; set; }
            public string EventDate { get; set; }
        }

        [HttpPost("event-confirmation")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendEventConfirmation([FromBody] EventConfirmationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.UserName) || 
                string.IsNullOrWhiteSpace(request.EventName) || string.IsNullOrWhiteSpace(request.EventDate))
            {
                return BadRequest("Sva polja su obavezna.");
            }

            try
            {
                var emailAddress = new System.Net.Mail.MailAddress(request.Email);
            }
            catch
            {
                return BadRequest("Email adresa nije validna.");
            }

            try
            {
                await _gmailService.SendEventConfirmationEmailAsync(request.Email, request.UserName, request.EventName, request.EventDate);
                return Ok(new { success = true, message = "Potvrda rezervacije je uspešno poslata." });
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Došlo je do greške prilikom slanja potvrde rezervacije.", error = ex.Message });
            }
        }

        public class NewEventNotificationRequest
        {
            public string Email { get; set; }
            public string UserName { get; set; }
            public string EventName { get; set; }
            public string EventDate { get; set; }
            public string EventLocation { get; set; }
        }

        [HttpPost("new-event-notification")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> SendNewEventNotification([FromBody] NewEventNotificationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.UserName) || 
                string.IsNullOrWhiteSpace(request.EventName) || string.IsNullOrWhiteSpace(request.EventDate) ||
                string.IsNullOrWhiteSpace(request.EventLocation))
            {
                return BadRequest("Sva polja su obavezna.");
            }

            try
            {
                var emailAddress = new System.Net.Mail.MailAddress(request.Email);
            }
            catch
            {
                return BadRequest("Email adresa nije validna.");
            }

            try
            {
                await _gmailService.SendNewEventNotificationAsync(request.Email, request.UserName, request.EventName, request.EventDate, request.EventLocation);
                return Ok(new { success = true, message = "Obaveštenje o novom događaju je uspešno poslato." });
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Došlo je do greške prilikom slanja obaveštenja.", error = ex.Message });
            }
        }
    }
} 