using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System;

namespace Eventura.API.Models
{
    public class ImageCache
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        public string OriginalId { get; set; } = string.Empty; // ID slike ili hash originalnog Base64
        public string Type { get; set; } = string.Empty; // thumbnail, preview, full, custom
        public int Width { get; set; }
        public int Height { get; set; }
        public string Base64 { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } 
    }
} 