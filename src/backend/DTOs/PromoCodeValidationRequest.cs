using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class PromoCodeValidationRequest
    {
        [JsonPropertyName("promoCode")]
        public string PromoCode { get; set; } = string.Empty;
        
        [JsonPropertyName("eventId")]
        public string EventId { get; set; } = string.Empty;
        
        [JsonPropertyName("tipKarte")]
        public string TipKarte { get; set; } = string.Empty;
        
        [JsonPropertyName("ticketType")]
        public string TicketType { get; set; } = string.Empty;
        
        [JsonPropertyName("cartItems")]
        public List<CartItemDto> CartItems { get; set; } = new();
        
        [JsonPropertyName("userId")]
        public string UserId { get; set; } = string.Empty;
    }

    [BsonIgnoreExtraElements]
    public class PromoCodeValidationResponse
    {
        [JsonPropertyName("isValid")]
        public bool IsValid { get; set; }
        
        [JsonPropertyName("message")]
        public string Message { get; set; } = string.Empty;
        
        [JsonPropertyName("discountAmount")]
        public decimal DiscountAmount { get; set; }
        
        [JsonPropertyName("originalTotal")]
        public decimal OriginalTotal { get; set; }
        
        [JsonPropertyName("finalTotal")]
        public decimal FinalTotal { get; set; }
        
        [JsonPropertyName("maxUsages")]
        public int MaxUsages { get; set; }
        
        [JsonPropertyName("remainingUsages")]
        public int RemainingUsages { get; set; }
    }
}
