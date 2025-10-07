using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Text.Json.Serialization;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class CartItemDto
    {
        public string EventId { get; set; } = string.Empty;
        public string TipKarte { get; set; } = string.Empty;
        public int Kolicina { get; set; }
        public string NazivDogadjaja { get; set; } = string.Empty;
        public decimal Cena { get; set; }
        
        // Nova polja za čuvanje informacija o tipu karte
        public string? TicketCategory { get; set; } = null; // 'bundle', 'daily', 'legacy'
        
        // Alias za frontend koji šalje "ticketType"
        [JsonPropertyName("ticketType")]
        public string? TicketType { get; set; } = null;
        public int? Dan { get; set; } = null; // Broj dana za dnevne karte
        public DateTime? Datum { get; set; } = null; // Konkretan datum za dnevne karte
    }
}