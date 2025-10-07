using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.Models
{
    [BsonIgnoreExtraElements]
    public class ResourceReservation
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
}
