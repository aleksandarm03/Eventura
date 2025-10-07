using System.Text.Json.Serialization;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class CreateTicketsRequest
    {
        [JsonPropertyName("userId")]
        public string UserId { get; set; } = string.Empty;
        
        [JsonPropertyName("cartItems")]
        public List<CartItemDto> CartItems { get; set; } = new();
        
        [JsonPropertyName("totalAmount")]
        public decimal TotalAmount { get; set; }
        
        [JsonPropertyName("appliedPromoCodes")]
        public List<PromoCodeApplication>? AppliedPromoCodes { get; set; }
    }
} 