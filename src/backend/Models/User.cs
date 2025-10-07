using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson.Serialization.Serializers;
using MongoDB.Bson.Serialization;
using Eventura.API.Enums;
using System;
using System.Text.Json.Serialization;

namespace Eventura.API.Models
{
    [BsonIgnoreExtraElements]
    public class User
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        public string Ime { get; set; } = string.Empty;
        public string Prezime { get; set; } = string.Empty;
        [BsonSerializer(typeof(DatumRodjenjaSerializer))]
        public string DatumRodjenja { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Lozinka { get; set; }= string.Empty;
        public string Pol { get; set; } = string.Empty;
        public string Telefon { get; set; } = string.Empty;
        public string Grad { get; set; } = string.Empty;
        public string Drzava { get; set; } = "RS"; // Dodajem polje za državu
        public string? JMBG { get; set; } = null;

        [BsonRepresentation(BsonType.String)]
        public UserRole Role { get; set; } = UserRole.KORISNIK;
        public decimal Balans { get; set; }

        // Email verifikacija polja
        public bool EmailVerifikovan { get; set; } = false;
        public string? EmailVerifikacioniToken { get; set; }
        public DateTime? EmailVerifikacioniTokenExpires { get; set; }

        // Promena email-a (potvrda nove adrese)
        public string? PendingNewEmail { get; set; }
        public string? EmailChangeToken { get; set; }
        public DateTime? EmailChangeTokenExpires { get; set; }

        // Revert email-a (vraćanje na stari)
        public string? EmailRevertToken { get; set; }
        public DateTime? EmailRevertTokenExpires { get; set; }

        // Password reset polja
        public string? PasswordResetToken { get; set; }
        public DateTime? PasswordResetTokenExpires { get; set; }

        //Refresh Token
        public string RefreshToken { get; set; }
        public DateTime RefreshTokenExpiry { get; set; }


        public List<Ticket> KupljeneKarte { get; set; } = new();
        public List<string> KreiraniEventovi { get; set; } = new();
        public List<string> PrijavljeniEventovi { get; set; } = new();
        public OrganizacijaInfo? Organizacija { get; set; }
        public List<CartItem> Korpa { get; set; } = new();
        public List<Resource>? KreiraniResursi { get; set; } = new(); // Ako je DOBAVLJAC
        public List<RezervisanResurs> RezervisaniResursi { get; set; } = new(); // Nova polja za rezervisane resurse
        public bool Odobreno { get; set; }
        public string? Slika { get; set; }
        public List<string> FavoriteEventIds { get; set; } = new();
        
        // CRM polje - true ako je korisnik popunio preferencije, false ako nije
        public bool CRM { get; set; } = false;

        [BsonIgnoreExtraElements]
        public class CartItem
        {
            public string EventId { get; set; } = string.Empty;
            public string TipKarte { get; set; } = string.Empty;
            public int Kolicina { get; set; } = 0;
            public string NazivDogadjaja { get; set; } = string.Empty;
            public string BannerSlika { get; set; } = string.Empty;
            public decimal Cena { get; set; } = 0;
            
            // Nova polja za čuvanje informacija o tipu karte
            public string? TicketCategory { get; set; } = null; // 'bundle', 'daily', 'legacy'
            public int? Dan { get; set; } = null; // Broj dana za dnevne karte
            public DateTime? Datum { get; set; } = null; // Konkretan datum za dnevne karte

            // Polja za resurse
            public string? ResursId { get; set; } = null;
            public string? Naziv { get; set; } = null; // Naziv resursa
            public DateTime? DatumDodavanja { get; set; } = null; // Datum dodavanja u korpu

            // JSON alias za kompatibilnost sa frontendom (očekuje 'ticketType')
            [JsonPropertyName("ticketType")]
            public string? TicketType
            {
                get => TicketCategory;
                set => TicketCategory = value;
            }
        }
        
        [BsonIgnoreExtraElements]
        public class RezervisanResurs
        {
            public string EventId { get; set; } = string.Empty;
            public string ResursId { get; set; } = string.Empty;
            public int Kolicina { get; set; } = 1;
            public decimal Cena { get; set; } = 0;
            public DateTime DatumRezervacije { get; set; } = DateTime.UtcNow;
        }
        
        [BsonIgnoreExtraElements]
        public class OrganizacijaInfo
        {
            public string? PIB { get; set; }
            public string? Naziv { get; set; }
            public string? Adresa { get; set; }
            public string? Opis { get; set; }
            public string? Logo { get; set; }
        }

        [BsonElement("KorisnikovePreferencije")]
        public PreferencijeKorisnika? KorisnikovePreferencije { get; set; }

        // Model za preferencije korisnika
        [BsonIgnoreExtraElements]
        public class PreferencijeKorisnika
        {
            public List<string>? VrsteDogadjaja { get; set; } // Više odgovora
            public List<string>? MestoDogadjaja { get; set; } // Više odgovora
            public string? PosetaDogadjajima { get; set; } // Jedan odgovor
            public string? PartnerNaDogadjaju { get; set; } // Jedan odgovor
            public decimal? MaksimalnaCena { get; set; } // Maksimalna cena karte
        }
    }

    // Custom serializer za DatumRodjenja koji rukuje sa različitim tipovima
    public class DatumRodjenjaSerializer : SerializerBase<string>
    {
        public override string Deserialize(BsonDeserializationContext context, BsonDeserializationArgs args)
        {
            var type = context.Reader.GetCurrentBsonType();
            
            switch (type)
            {
                case BsonType.String:
                    return context.Reader.ReadString();
                case BsonType.DateTime:
                    var dateTime = context.Reader.ReadDateTime();
                    return dateTime.ToString("yyyy-MM-dd");
                case BsonType.Document:
                    // Ako je BSON dokument (npr. $date objekat)
                    var doc = BsonDocumentSerializer.Instance.Deserialize(context, args);
                    if (doc.Contains("$date"))
                    {
                        var dateValue = doc["$date"];
                        if (dateValue.BsonType == BsonType.DateTime)
                        {
                            var dt = dateValue.ToUniversalTime();
                            return dt.ToString("yyyy-MM-dd");
                        }
                    }
                    return string.Empty;
                default:
                    context.Reader.SkipValue();
                    return string.Empty;
            }
        }

        public override void Serialize(BsonSerializationContext context, BsonSerializationArgs args, string value)
        {
            if (string.IsNullOrEmpty(value))
            {
                context.Writer.WriteString(string.Empty);
            }
            else
            {
                context.Writer.WriteString(value);
            }
        }
    }
}
