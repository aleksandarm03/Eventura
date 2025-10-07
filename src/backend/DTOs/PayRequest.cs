using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class PayRequest
    {
        [JsonPropertyName("amount")]
        public decimal Amount { get; set; }
        
        [JsonPropertyName("appliedPromoCodes")]
        public List<PromoCodeApplication>? AppliedPromoCodes { get; set; }
        
        [JsonPropertyName("resourceReservations")]
        public List<ResourceReservationRequest>? ResourceReservations { get; set; }
    }

    [BsonIgnoreExtraElements]
    public class ResourceReservationRequest
    {
        [JsonPropertyName("eventId")]
        public string EventId { get; set; } = string.Empty;
        
        [JsonPropertyName("resourceId")]
        public string ResourceId { get; set; } = string.Empty;
        
        [JsonPropertyName("dayIndex")]
        public int DayIndex { get; set; }
        
        [JsonPropertyName("quantity")]
        public int Quantity { get; set; } = 1;
    }
} 