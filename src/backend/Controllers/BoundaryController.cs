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
        [Authorize]
        public async Task<IActionResult> SaveBoundaries(string eventId, [FromBody] List<object> boundaries)
        {
            try
            {
                Console.WriteLine($"Saving boundaries for event {eventId}, count: {boundaries?.Count ?? 0}");
                Console.WriteLine($"Boundaries data: {System.Text.Json.JsonSerializer.Serialize(boundaries)}");
                
                var eventData = await _eventService.GetByIdRawAsync(eventId);
                if (eventData == null)
                    return NotFound("Događaj nije pronađen.");

                Console.WriteLine($"Event found, current locations count: {eventData.Lokacije?.Count ?? 0}");

                if (eventData.Lokacije == null || eventData.Lokacije.Count == 0)
                {
                    Console.WriteLine("Creating new location with boundaries");
                    eventData.Lokacije = new List<Event.LokacijaInfo>
                    {
                        new Event.LokacijaInfo
                        {
                            Grad = "Beograd",
                            Mapa = "",
                            Markeri = new List<Event.MarkerInfo>(),
                            Granice = boundaries
                        }
                    };
                }
                else
                {
                    Console.WriteLine($"Updating boundaries in existing location 0");
                    Console.WriteLine($"Before update - Granice count: {eventData.Lokacije[0].Granice?.Count ?? 0}");
                    
                    // Konvertuj JsonElement u object ako je potrebno
                    var convertedBoundaries = new List<object>();
                    foreach (var boundary in boundaries)
                    {
                        if (boundary is JsonElement jsonElement)
                        {
                            convertedBoundaries.Add(ConvertJsonElementToObject(jsonElement));
                        }
                        else
                        {
                            convertedBoundaries.Add(boundary);
                        }
                    }
                    
                    eventData.Lokacije[0].Granice = convertedBoundaries;
                    Console.WriteLine($"After update - Granice count: {eventData.Lokacije[0].Granice?.Count ?? 0}");
                    Console.WriteLine($"After update - Granice data: {System.Text.Json.JsonSerializer.Serialize(eventData.Lokacije[0].Granice)}");
                }

                Console.WriteLine($"Saving event with {eventData.Lokacije[0].Granice?.Count ?? 0} boundaries");
                await _eventService.ReplaceEventAsync(eventData);
                Console.WriteLine($"Save completed successfully");
                
                // Proverimo da li su se stvarno sačuvali
                var savedEvent = await _eventService.GetByIdRawAsync(eventId);
                Console.WriteLine($"After save - Lokacije count: {savedEvent?.Lokacije?.Count ?? 0}");
                Console.WriteLine($"After save - Granice count: {savedEvent?.Lokacije?.FirstOrDefault()?.Granice?.Count ?? 0}");
                Console.WriteLine($"After save - Granice data: {System.Text.Json.JsonSerializer.Serialize(savedEvent?.Lokacije?.FirstOrDefault()?.Granice)}");
                
                return Ok(new { message = "Granice su uspešno sačuvane." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error saving boundaries: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, new { message = "Greška pri čuvanju granica", error = ex.Message });
            }
        }
    }
} 