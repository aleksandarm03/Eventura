using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using Eventura.API.Enums;

namespace Eventura.API.Models
{
    public class Notification
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;
        
        [BsonRepresentation(BsonType.ObjectId)]  
        [BsonElement("eventId")]
        public string EventId { get; set; } = string.Empty;
        
        [BsonElement("naziv")]
        public string Naziv { get; set; } = string.Empty;

        [BsonElement("tip")]
        public NotificationType Tip { get; set; } = NotificationType.COMMON;
        
        [BsonElement("tekst")]
        public string Tekst { get; set; } = string.Empty;
        
        [BsonElement("datumSlanja")]
        public DateTime DatumSlanja { get; set; }
        
        [BsonElement("userNotifications")]
        public List<UserNotification> UserNotifications { get; set; } = new List<UserNotification>();
        
        [BsonElement("readCount")]
        public int ReadCount { get; set; } = 0;
    }
}
