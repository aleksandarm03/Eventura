using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.DTOs
{
    public class CustomIconDto
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        public string Naziv { get; set; } = string.Empty;
        public string Opis { get; set; } = string.Empty;
        public string Kategorija { get; set; } = string.Empty;
        public string Slika { get; set; } = string.Empty; // Base64 slika
        public string VlasnikId { get; set; } = string.Empty;
        public bool Javno { get; set; } = false;
        public DateTime DatumKreiranja { get; set; } = DateTime.UtcNow;
        public int BrojKoriscenja { get; set; } = 0;
    }
} 