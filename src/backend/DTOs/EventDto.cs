using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System;
using System.Collections.Generic;
using Eventura.API.DTOs;
using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations;

namespace Eventura.API.DTOs
{
    public class EventDto
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [Required(ErrorMessage = "Naziv događaja je obavezan")]
        [MinLength(1, ErrorMessage = "Naziv događaja ne može biti prazan")]
        public string Naziv { get; set; } = string.Empty;
        public string Opis { get; set; } = string.Empty;
        public string Kategorija { get; set; } = string.Empty;
        public List<EventImageDto> Slike { get; set; } = new();
        public DateTime DatumOd { get; set; }
        public DateTime DatumDo { get; set; }
        public string VremePocetka { get; set; } = string.Empty;
        public List<LokacijaInfo> Lokacije { get; set; } = new();
        public int Kapacitet { get; set; }
        public List<TipUlazniceDto> TipoviUlaznica { get; set; } = new();
        public List<string> DobavljaciKategorije { get; set; } = new();
        public List<DanInfo> Dani { get; set; } = new();
        public List<string> KupljeneKarte { get; set; } = new();
        public List<ResourceDto> Resursi { get; set; } = new();
        public List<PromoKodInfo> PromoKodovi { get; set; } = new();
        public string Blog { get; set; } = string.Empty;
        public string SmestajPonuda { get; set; } = string.Empty;
        public bool Objavljeno { get; set; } = false;
        public bool IsFavourite { get; set; } = false;

        [BsonIgnoreExtraElements]
        public class EventImageDto
        {
            public string Base64 { get; set; } = string.Empty;
            public bool Banner { get; set; } = false;
        }

        [BsonIgnoreExtraElements]
        public class LokacijaInfo
        {
            public string Grad { get; set; } = string.Empty;
            public string Mapa { get; set; } = string.Empty;
            public List<MarkerInfo> Markeri { get; set; } = new();
            public List<object> Granice { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class MarkerInfo
        {
            public double Lat { get; set; }
            public double Lon { get; set; }
            public string Naziv { get; set; } = string.Empty;
            public string Boja { get; set; } = string.Empty;
            public string Velicina { get; set; } = string.Empty;
            public string Oblik { get; set; } = string.Empty;
            public string CustomIcon { get; set; } = string.Empty; // Base64 slika ili URL
            public string IconType { get; set; } = string.Empty; // "default", "custom", "uploaded"
        }

        [BsonIgnoreExtraElements]
        public class TipUlazniceDto
        {
            [JsonPropertyName("tip")]
            public string Tip { get; set; } = string.Empty;
            
            [JsonPropertyName("bundleKarta")]
            public BundleKartaDto? BundleKarta { get; set; }
            
            [JsonPropertyName("dnevneKarte")]
            public List<DnevnaKartaDto> DnevneKarte { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class BundleKartaDto
        {
            [JsonPropertyName("cena")]
            public decimal Cena { get; set; }
            
            [JsonPropertyName("kolicina")]
            public int Kolicina { get; set; }
            
            [JsonPropertyName("brKupljenihKarata")]
            public int BrKupljenihKarata { get; set; } = 0;
            
            [JsonPropertyName("aktivna")]
            public bool Aktivna { get; set; } = true;
        }

        [BsonIgnoreExtraElements]
        public class DnevnaKartaDto
        {
            [JsonPropertyName("dan")]
            public int Dan { get; set; }
            
            [JsonPropertyName("datum")]
            public DateTime Datum { get; set; }
            
            [JsonPropertyName("cena")]
            public decimal Cena { get; set; }
            
            [JsonPropertyName("kolicina")]
            public int Kolicina { get; set; }
            
            [JsonPropertyName("brKupljenihKarata")]
            public int BrKupljenihKarata { get; set; } = 0;
            
            [JsonPropertyName("aktivna")]
            public bool Aktivna { get; set; } = true;
        }

        [BsonIgnoreExtraElements]
        public class DanInfo
        {
            public DateTime Datum { get; set; }
            public string VremePocetka { get; set; } = string.Empty;
            public string VremeZavrsetka { get; set; } = string.Empty;
            public string Opis { get; set; } = string.Empty;
            public string Naziv { get; set; } = string.Empty;
            public List<string> PrijavljeniDobavljaci { get; set; } = new();
            public List<ResourceRegistrationDto> PrijavljeniResursi { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class ResourceRegistrationDto
        {
            public string ResourceId { get; set; } = string.Empty;
            public string SupplierId { get; set; } = string.Empty;
        }

        [BsonIgnoreExtraElements]
        public class PromoKodInfo
        {
            public string Naziv { get; set; } = string.Empty;
            public bool Aktivnost { get; set; }
            public DateTime DatumDo { get; set; }
            public decimal Popust { get; set; }
            public string TipPopusta { get; set; } = string.Empty; // "percent" ili "fixed"
            public int MaxIskoriscenja { get; set; }
            public int BrIskoriscenih { get; set; } = 0;
        }
    }
}

// Ove klase treba da budu van EventDto klase!
public class RequestResourceRequest
{
    public string SupplierId { get; set; } = string.Empty;
    public List<string> ResourceIds { get; set; } = new List<string>();
}

public class ApplyResourceRequest
{
    public List<int> DayIndexes { get; set; } = new List<int>();
}