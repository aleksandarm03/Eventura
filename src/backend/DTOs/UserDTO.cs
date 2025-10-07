using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

using Eventura.API.Enums;
using Eventura.API.Models;
using Eventura.API.DTOs;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class UserDto
    {
        /// <summary>
        /// Jedinstveni identifikator korisnika
        /// </summary>
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;
        /// <summary>
        /// Ime korisnika
        /// </summary>
        public string Ime { get; set; } = string.Empty;
        /// <summary>
        /// Prezime korisnika
        /// </summary>
        public string Prezime { get; set; } = string.Empty;
        /// <summary>
        /// Datum rođenja korisnika
        /// </summary>
        public string DatumRodjenja { get; set; } = string.Empty;
        /// <summary>
        /// Email adresa korisnika
        /// </summary>
        public string Email { get; set; } = string.Empty;
        /// <summary>
        /// Pol korisnika
        /// </summary>
        public string Pol { get; set; } = string.Empty;
        /// <summary>
        /// Broj telefona korisnika
        /// </summary>
        public string Telefon { get; set; } = string.Empty;
        /// <summary>
        /// Grad korisnika
        /// </summary>
        public string Grad { get; set; } = string.Empty;
        /// <summary>
        /// Država korisnika (default RS)
        /// </summary>
        public string Drzava { get; set; } = string.Empty;
        /// <summary>
        /// Uloga korisnika (KORISNIK, ORGANIZATOR, DOBAVLJAC, SUPER_ADMIN)
        /// </summary>
        [BsonRepresentation(BsonType.String)]
        public UserRole Role { get; set; } = UserRole.KORISNIK;
        /// <summary>
        /// Balans korisnika
        /// </summary>
        public decimal Balans { get; set; } = 0;
        /// <summary>
        /// Lista kupljenih karata (TicketDto objekti)
        /// </summary>
        public List<TicketDto> KupljeneKarte { get; set; } = new();
        /// <summary>
        /// Lista ID-jeva događaja koje je korisnik kreirao
        /// </summary>
        public List<string> Events { get; set; } = new();
        /// <summary>
        /// Lista ID-jeva događaja na koje je korisnik prijavljen
        /// </summary>
        public List<string> PrijavljeniEventovi { get; set; } = new();
        /// <summary>
        /// Organizacija korisnika (PIB, Naziv, Adresa, Opis, Logo)
        /// </summary>
        public OrganizacijaInfo? Organizacija { get; set; }
        /// <summary>
        /// Lista resursa koje je korisnik kreirao (ako je dobavljač)
        /// </summary>
        public List<ResourceDto>? KreiraniResursi { get; set; } = new();
        
        /// <summary>
        /// Lista rezervisanih resursa korisnika
        /// </summary>
        public List<RezervisanResursDto> RezervisaniResursi { get; set; } = new();
        
        /// <summary>
        /// Da li je korisnik odobren
        /// </summary>
        public bool Odobreno { get; set; } = false;
        /// <summary>
        /// Slika korisnika (link ili base64)
        /// </summary>
        public string? Slika { get; set; }
        

        /// <summary>
        /// Preferencije korisnika (odgovori na pitanja)
        /// </summary>
        public PreferencijeKorisnikaDto? PreferencijeKorisnika { get; set; }
        
        /// <summary>
        /// CRM polje - true ako je korisnik popunio preferencije, false ako nije
        /// </summary>
        public bool CRM { get; set; } = false;

        [BsonIgnoreExtraElements]
        public class OrganizacijaInfo
        {
            public string? PIB { get; set; }
            public string? Naziv { get; set; }
            public string? Adresa { get; set; }
            public string? Opis { get; set; }
            public string? Logo { get; set; }
        }

        [BsonIgnoreExtraElements]
        public class PreferencijeKorisnikaDto
        {
            public List<string>? VrsteDogadjaja { get; set; } // Više odgovora
            public List<string>? MestoDogadjaja { get; set; } // Više odgovora
            public string? PosetaDogadjajima { get; set; } // Jedan odgovor
            public string? PartnerNaDogadjaju { get; set; } // Jedan odgovor
            public decimal? MaksimalnaCena { get; set; } // Maksimalna cena karte
        }

        /// <summary>
        /// DTO za rezervisane resurse
        /// </summary>
        public class RezervisanResursDto
        {
            public string EventId { get; set; } = string.Empty;
            public string ResursId { get; set; } = string.Empty;
            public int Kolicina { get; set; } = 1;
            public decimal Cena { get; set; } = 0;
            public DateTime DatumRezervacije { get; set; } = DateTime.UtcNow;
        }
    }
}