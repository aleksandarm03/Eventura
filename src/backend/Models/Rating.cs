using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.Models
{
    public class Rating
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string UserId { get; set; } = string.Empty;

        public int Value { get; set; }

        public DateTime Date { get; set; } = DateTime.UtcNow;
    }
} 