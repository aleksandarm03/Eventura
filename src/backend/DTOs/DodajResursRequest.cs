using System;
using System.Text.Json.Serialization;

namespace Eventura.API.DTOs
{
    public class DodajResursRequest
    {
        [JsonPropertyName("eventId")]
        public string EventId { get; set; } = string.Empty;
        
        [JsonPropertyName("resursId")]
        public string ResursId { get; set; } = string.Empty;
        
        [JsonPropertyName("cena")]
        public decimal Cena { get; set; }
        
        [JsonPropertyName("naziv")]
        public string Naziv { get; set; } = string.Empty;
    }
}
