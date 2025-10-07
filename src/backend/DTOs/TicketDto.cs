using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using Eventura.API.Enums;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class TicketDto
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.String)]
        public TicketType Tip { get; set; } = TicketType.REGULAR; // dva puta tip karte?
        public string QrKod { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string EventId { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string OrganizatorId { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string KupacId { get; set; } = string.Empty;

        public decimal Cena { get; set; }
        public DateTime DatumKupovine { get; set; }
        public bool Aktivna { get; set; } = true;
        public string TipKarte { get; set; } = string.Empty;  // dva puta tip karte?
        public string NazivEventa { get; set; } = string.Empty;
        public DateTime DatumEventa { get; set; }

        // Nova polja za čuvanje informacija o tipu karte
        public string? TicketCategory { get; set; } // 'bundle', 'daily', 'legacy'
        public int? Dan { get; set; } // Broj dana za dnevne karte
        public DateTime? Datum { get; set; } // Konkretan datum za dnevne karte

        public List<string> PromoKodovi { get; set; } = new();

        public bool Validirana { get; set; } = false;

        public class PromoKodInfo
        {
            [BsonId]
            [BsonRepresentation(BsonType.ObjectId)]
            public string Id { get; set; } = string.Empty;

            public string Naziv { get; set; } = string.Empty;
            public DateTime DatumOd { get; set; }
            public DateTime DatumDo { get; set; }
            public int Kolicina { get; set; }
            public List<string> IskoristeniUseri { get; set; } = new();
        }
    }
}