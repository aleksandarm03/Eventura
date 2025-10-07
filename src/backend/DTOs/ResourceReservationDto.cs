using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Text.Json.Serialization;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class ResourceReservationDto
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string UserId { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string EventId { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string ResourceId { get; set; } = string.Empty;

        public string ResourceName { get; set; } = string.Empty;
        public string ResourceType { get; set; } = string.Empty;
        public string ResourceCategory { get; set; } = string.Empty;
        public string ResourceDescription { get; set; } = string.Empty;
        public string ResourceImage { get; set; } = string.Empty;

        public DateTime ReservationDate { get; set; }
        public DateTime EventDate { get; set; }
        public int DayIndex { get; set; } // Indeks dana u eventu
        public string DayName { get; set; } = string.Empty;

        public int Quantity { get; set; } = 1;
        public decimal PricePerUnit { get; set; } = 0;
        public decimal TotalPrice { get; set; } = 0;

        public string Status { get; set; } = "PENDING"; // PENDING, CONFIRMED, CANCELLED
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Dodatne informacije o resursu
        public string SupplierId { get; set; } = string.Empty;
        public string SupplierName { get; set; } = string.Empty;
    }

    [BsonIgnoreExtraElements]
    public class CreateResourceReservationRequest
    {
        public string EventId { get; set; } = string.Empty;
        public string ResourceId { get; set; } = string.Empty;
        public int DayIndex { get; set; }
        public int Quantity { get; set; } = 1;
    }

    [BsonIgnoreExtraElements]
    public class UpdateResourceReservationRequest
    {
        public int Quantity { get; set; } = 1;
        public string Status { get; set; } = "CONFIRMED";
    }

    [BsonIgnoreExtraElements]
    public class ResourceReservationResponse
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public ResourceReservationDto? Reservation { get; set; }
        public decimal TotalPrice { get; set; } = 0;
    }
}
