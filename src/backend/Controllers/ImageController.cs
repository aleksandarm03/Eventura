using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using Eventura.API.Services;
using MongoDB.Driver;
using Eventura.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ImageController : ControllerBase
    {
        private readonly ImageScalingService _scalingService;
        private readonly IMongoDatabase _database;
        public ImageController(ImageScalingService scalingService, IMongoDatabase database)
        {
            _scalingService = scalingService;
            _database = database;
        }

        public class ScaleRequest
        {
            public string Base64 { get; set; }
            public int? MaxWidth { get; set; }
            public int? MaxHeight { get; set; }
            public string Type { get; set; } = "scaled";
        }

        [HttpPost("scale")]
        [Authorize(AuthenticationSchemes = "Bearer")]
        [EnableRateLimiting("Images")]
        public async Task<IActionResult> Scale([FromBody] ScaleRequest req)
        {
            if (string.IsNullOrEmpty(req.Base64))
                return BadRequest(new { message = "Neispravan zahtev." });
            try
            {
                var scaled = await _scalingService.GetOrCreateScaledImageAsync(req.Base64, req.MaxWidth, req.MaxHeight, req.Type);
                return Ok(new { base64 = scaled });
            }
            catch
            {
                return StatusCode(500, new { message = "Greška pri obradi slike." });
            }
        }

        [HttpGet("scale-by-id")]
        [Authorize(AuthenticationSchemes = "Bearer")]
        [EnableRateLimiting("Images")]
        public async Task<IActionResult> ScaleById([FromQuery] string entityType, [FromQuery] string entityId, [FromQuery] int? maxWidth, [FromQuery] int? maxHeight, [FromQuery] string type = "scaled", [FromQuery] int index = 0)
        {
            if (string.IsNullOrEmpty(entityType) || string.IsNullOrEmpty(entityId))
                return BadRequest(new { message = "Neispravan zahtev." });
            string? base64 = null;
            if (entityType.ToLower() == "user")
            {
                var users = _database.GetCollection<User>("Users");
                var user = await users.Find(u => u.Id == entityId).FirstOrDefaultAsync();
                base64 = user?.Slika;
            }
            else if (entityType.ToLower() == "resource")
            {
                var resources = _database.GetCollection<Resource>("Resources");
                var res = await resources.Find(r => r.Id == entityId).FirstOrDefaultAsync();
                base64 = res?.Slika;
            }
            else if (entityType.ToLower() == "event")
            {
                var events = _database.GetCollection<Event>("Events");
                var ev = await events.Find(e => e.Id == entityId).FirstOrDefaultAsync();
                if (ev != null && ev.Slike != null && ev.Slike.Count > index)
                    base64 = ev.Slike[index].Base64;
            }
            if (string.IsNullOrEmpty(base64))
                return NotFound(new { message = "Slika nije pronađena." });
            try
            {
                var scaled = await _scalingService.GetOrCreateScaledImageAsync(base64, maxWidth, maxHeight, type);
                return Ok(new { base64 = scaled });
            }
            catch
            {
                return StatusCode(500, new { message = "Greška pri obradi slike." });
            }
        }

        [HttpGet("original-by-id")]
        [Authorize(AuthenticationSchemes = "Bearer")]
        [EnableRateLimiting("Images")]
        public async Task<IActionResult> GetOriginalById([FromQuery] string entityType, [FromQuery] string entityId, [FromQuery] int index = 0)
        {
            if (string.IsNullOrEmpty(entityType) || string.IsNullOrEmpty(entityId))
                return BadRequest(new { message = "Neispravan zahtev." });
            string? base64 = null;
            if (entityType.ToLower() == "user")
            {
                var users = _database.GetCollection<User>("Users");
                var user = await users.Find(u => u.Id == entityId).FirstOrDefaultAsync();
                base64 = user?.Slika;
            }
            else if (entityType.ToLower() == "resource")
            {
                var resources = _database.GetCollection<Resource>("Resources");
                var res = await resources.Find(r => r.Id == entityId).FirstOrDefaultAsync();
                base64 = res?.Slika;
            }
            else if (entityType.ToLower() == "event")
            {
                var events = _database.GetCollection<Event>("Events");
                var ev = await events.Find(e => e.Id == entityId).FirstOrDefaultAsync();
                if (ev != null && ev.Slike != null && ev.Slike.Count > index)
                    base64 = ev.Slike[index].Base64;
            }
            if (string.IsNullOrEmpty(base64))
                return NotFound(new { message = "Slika nije pronađena." });
            try
            {
                return Ok(new { base64 = base64 });
            }
            catch
            {
                return StatusCode(500, new { message = "Greška pri obradi slike." });
            }
        }
    }
} 