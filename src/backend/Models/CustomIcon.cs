using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Eventura.API.Models
{
    public class CustomIcon
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonElement("Naziv")]
        public string Naziv { get; set; } = string.Empty;

        [BsonElement("Opis")]
        public string Opis { get; set; } = string.Empty;

        [BsonElement("Kategorija")]
        public string Kategorija { get; set; } = string.Empty; // "food", "entertainment", "transport", "custom"

        [BsonElement("Slika")]
        public string Slika { get; set; } = string.Empty; // Base64 slika

        [BsonElement("VlasnikId")]
        [BsonRepresentation(BsonType.ObjectId)]
        public string VlasnikId { get; set; } = string.Empty; // ID korisnika koji je kreirao ikonu

        [BsonElement("Javno")]
        public bool Javno { get; set; } = false; // Da li je ikona javno dostupna

        [BsonElement("DatumKreiranja")]
        public DateTime DatumKreiranja { get; set; } = DateTime.UtcNow;

        [BsonElement("BrojKoriscenja")]
        public int BrojKoriscenja { get; set; } = 0; // Koliko puta je ikona korišćena
    }
} 