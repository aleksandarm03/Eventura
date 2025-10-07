using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.Models
{
    public class UserNotification
    {
        [BsonRepresentation(BsonType.ObjectId)]
        [BsonElement("userId")]
        public string UserId { get; set; } = string.Empty;
        
        [BsonElement("isRead")]
        public bool IsRead { get; set; } = false;
        
        [BsonElement("isDeleted")]
        public bool IsDeleted { get; set; } = false;
        
        [BsonElement("readAt")]
        public DateTime? ReadAt { get; set; } = null;
    }
}
