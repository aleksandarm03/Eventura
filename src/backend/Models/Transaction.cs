using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System;

namespace Eventura.API.Models
{
    [BsonIgnoreExtraElements]
    public class Transaction
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string UserId { get; set; } = string.Empty;

        public decimal Amount { get; set; }
        public string Currency { get; set; } = "RSD";
        public string Status { get; set; } = "PENDING"; // PENDING, SUCCESS, FAILED
        public string PaymentType { get; set; } = string.Empty; // Card, PayPal
        public string? BraintreeTransactionId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string? Description { get; set; }
    }
} 