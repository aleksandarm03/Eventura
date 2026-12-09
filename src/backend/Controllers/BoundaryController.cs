using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Eventura.API.DTOs;
using Eventura.API.Models;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using System.Linq;
using System.Text.Json;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/event")]
    public class BoundaryController : ControllerBase
    {
        private readonly EventService _eventService;

        public BoundaryController(EventService eventService)
        {
            _eventService = eventService;
        }

        private object ConvertJsonElementToObject(JsonElement element)
        {
            switch (element.ValueKind)
            {
                case JsonValueKind.Object:
                    var obj = new Dictionary<string, object>();
                    foreach (var property in element.EnumerateObject())
                    {
                        obj[property.Name] = ConvertJsonElementToObject(property.Value);
                    }
                    return obj;
                case JsonValueKind.Array:
                    var array = new List<object>();
                    foreach (var item in element.EnumerateArray())
                    {
                        array.Add(ConvertJsonElementToObject(item));
                    }
                    return array;
                case JsonValueKind.String:
                    return element.GetString();
                case JsonValueKind.Number:
                    if (element.TryGetInt32(out int intValue))
                        return intValue;
                    if (element.TryGetDouble(out double doubleValue))
                        return doubleValue;
                    return element.GetDecimal();
                case JsonValueKind.True:
                    return true;
                case JsonValueKind.False:
                    return false;
                case JsonValueKind.Null:
                    return null;
                default:
                    return element.ToString();
            }
        }

        [HttpGet("{eventId}/boundaries")]
        [Authorize]
        public async Task<IActionResult> GetBoundaries(string eventId)
        {
            try
            {
                Console.WriteLine($"Getting boundaries for event {eventId}");
                var eventData = await _eventService.GetByIdAsync(eventId);
                if (eventData == null)
                    return NotFound("Događaj nije pronađen.");

                Console.WriteLine($"Event found, locations count: {eventData.Lokacije?.Count ?? 0}");
                var boundaries = eventData.Lokacije?.FirstOrDefault()?.Granice ?? new List<object>();
                Console.WriteLine($"Returning {boundaries?.Count ?? 0} boundaries");
                return Ok(boundaries);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error getting boundaries: {ex.Message}");
                return StatusCode(500, new { message = "Greška pri učitavanju granica", error = ex.Message });
            }
        }

        [HttpPost("{eventId}/boundaries")]
        [Eventura.API.Infrastructure.EventOwner("eventId")]
        public async Task<IActionResult> SaveBoundaries(string eventId, [FromBody] List<object> boundaries)
        {
            var eventData = await _eventService.GetByIdRawAsync(eventId);
            if (eventData == null)
                return NotFound("Događaj nije pronađen.");

            // JsonElement ne može direktno u MongoDB, pa se prvo konvertuje
            var converted = (boundaries ?? new List<object>())
                .Select(b => b is JsonElement element ? ConvertJsonElementToObject(element) : b)
                .ToList();

            if (eventData.Lokacije == null || eventData.Lokacije.Count == 0)
            {
                eventData.Lokacije = new List<Event.LokacijaInfo>
                {
                    new Event.LokacijaInfo { Grad = "", Mapa = "", Markeri = new List<Event.MarkerInfo>(), Granice = converted }
                };
            }
            else
            {
                eventData.Lokacije[0].Granice = converted;
            }

            await _eventService.ReplaceEventAsync(eventData);
            return Ok(new { message = "Granice su uspešno sačuvane." });
        }
    }
}
