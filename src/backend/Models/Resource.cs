using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Text.Json.Serialization;

namespace Eventura.API.Models
{
    [BsonIgnoreExtraElements]
    public class Resource
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        public string Naziv { get; set; } = string.Empty;

        public string Opis { get; set; } = string.Empty;
        public string Tip { get; set; } = string.Empty;
        [BsonRepresentation(BsonType.ObjectId)]
        [BsonElement("VlasnikId")]
        public string VlasnikId { get; set; } = string.Empty;
        public string Slika { get; set; } = string.Empty;
        public string Kategorija { get; set; } = string.Empty;

        public DateTime DatumOd { get; set; }
        public DateTime DatumDo { get; set; }
        public bool Dostupnost { get; set; }
        
        public RezervacijaInfo Rezervacija { get; set; } = new();
        
        [BsonIgnoreExtraElements]
        public class RezervacijaInfo
        {
            public bool ZaRezervaciju { get; set; } = false;
            public decimal Cena { get; set; } = 0;
            public int Kolicina { get; set; } = 0;
            public int Rezervisano { get; set; } = 0;
        }
    }
}