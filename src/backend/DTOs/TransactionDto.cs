using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class TransactionDto
    {
        public string Id { get; set; } = string.Empty;
        public string UserId { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "RSD";
        public string Status { get; set; } = "PENDING";
        public string PaymentType { get; set; } = string.Empty;
        public string? BraintreeTransactionId { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? Description { get; set; }
    }
} 