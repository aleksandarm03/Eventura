using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class PromoCodeApplication
    {
        [JsonPropertyName("promoCode")]
        public string PromoCode { get; set; } = string.Empty;
        
        [JsonPropertyName("tipKarte")]
        public string TipKarte { get; set; } = string.Empty;
        
        [JsonPropertyName("ticketType")]
        public string TicketType { get; set; } = string.Empty;
        
        [JsonPropertyName("dan")]
        public int? Dan { get; set; }
        
        [JsonPropertyName("datum")]
        public DateTime? Datum { get; set; }
        
        [JsonPropertyName("quantity")]
        public int Quantity { get; set; }
    }
}
