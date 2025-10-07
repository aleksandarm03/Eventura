using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson.Serialization.Serializers;
using System;
using System.Collections.Generic;
using Eventura.API.Models;
using MongoDB.Bson.Serialization;
using System.Text.Json.Serialization;

namespace Eventura.API.Models
{
    [BsonIgnoreExtraElements]
    public class Event
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        [BsonElement("id")]
        public string Id { get; set; } = string.Empty;

        [BsonRepresentation(BsonType.ObjectId)]
        public string? OrganizatorId { get; set; } //dodao ovo polje 

        public string Naziv { get; set; } = string.Empty;
        public string Opis { get; set; } = string.Empty;
        public string Kategorija { get; set; } = string.Empty;
        
        [BsonSerializer(typeof(SlikeSerializer))]
        public List<EventImage> Slike { get; set; } = new();
        
        public DateTime DatumOd { get; set; }
        public DateTime DatumDo { get; set; }
        public string VremePocetka { get; set; } = string.Empty;
        public List<LokacijaInfo> Lokacije { get; set; } = new();
        public int Kapacitet { get; set; }
        public List<TipUlaznice> TipoviUlaznica { get; set; } = new();
        public List<string> DobavljaciKategorije { get; set; } = new();
        public List<DanInfo> Dani { get; set; } = new();
        public List<string> KupljeneKarte { get; set; } = new();
        public List<Resource> Resursi { get; set; } = new();
        public List<PromoKodInfo> PromoKodovi { get; set; } = new();
        public List<string> PrijavljeniDobavljaci { get; set; } = new();
        public List<string> Obavestenja { get; set; } = new(); // ID-jevi poslatih obaveštenja
        public string Blog { get; set; } = string.Empty;
        public string SmestajPonuda { get; set; } = string.Empty;
        public bool Objavljeno { get; set; } = false;

        [BsonIgnoreExtraElements]
        public class EventImage
        {
            public string Base64 { get; set; } = string.Empty;
            public bool Banner { get; set; } = false;
        }

        // Custom serializer za backward compatibility
        [BsonIgnoreExtraElements]
        public class SlikeSerializer : SerializerBase<List<EventImage>>
        {
            public override List<EventImage> Deserialize(BsonDeserializationContext context, BsonDeserializationArgs args)
            {
                var type = context.Reader.GetCurrentBsonType();
                
                if (type == BsonType.Array)
                {
                    var array = BsonSerializer.Deserialize<BsonArray>(context.Reader);
                    var result = new List<EventImage>();
                    
                    foreach (var element in array)
                    {
                        if (element.BsonType == BsonType.String)
                        {
                            // Stari format - string
                            result.Add(new EventImage 
                            { 
                                Base64 = element.AsString, 
                                Banner = false 
                            });
                        }
                        else if (element.BsonType == BsonType.Document)
                        {
                            // Novi format - objekat
                            var doc = element.AsBsonDocument;
                            result.Add(new EventImage 
                            { 
                                Base64 = doc.GetValue("Base64", "").AsString, 
                                Banner = doc.GetValue("Banner", false).AsBoolean 
                            });
                        }
                    }
                    
                    return result;
                }
                
                return new List<EventImage>();
            }

            public override void Serialize(BsonSerializationContext context, BsonSerializationArgs args, List<EventImage> value)
            {
                var array = new BsonArray();
                foreach (var image in value)
                {
                    array.Add(new BsonDocument
                    {
                        { "Base64", image.Base64 },
                        { "Banner", image.Banner }
                    });
                }
                BsonSerializer.Serialize(context.Writer, array);
            }
        }

        [BsonIgnoreExtraElements]
        public class LokacijaInfo
        {
            [BsonElement("Grad")]
            public string Grad { get; set; } = string.Empty;
            [BsonElement("Mapa")]
            public string Mapa { get; set; } = string.Empty;
            [BsonElement("Markeri")]
            public List<MarkerInfo> Markeri { get; set; } = new();
            [BsonElement("Granice")]
            public List<object> Granice { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class MarkerInfo
        {
            [BsonElement("Lat")]
            public double Lat { get; set; }
            [BsonElement("Lon")]
            public double Lon { get; set; }
            [BsonElement("Naziv")]
            public string Naziv { get; set; } = string.Empty;
            [BsonElement("Boja")]
            public string Boja { get; set; } = string.Empty;
            [BsonElement("Velicina")]
            [BsonSerializer(typeof(VelicinaSerializer))]
            public string Velicina { get; set; } = string.Empty;
            [BsonElement("Oblik")]
            public string Oblik { get; set; } = string.Empty;
            [BsonElement("CustomIcon")]
            public string CustomIcon { get; set; } = string.Empty; // Base64 slika ili URL
            [BsonElement("IconType")]
            public string IconType { get; set; } = string.Empty; // "default", "custom", "uploaded"
        }

        // Custom serializer za Velicina property
        [BsonIgnoreExtraElements]
        public class VelicinaSerializer : SerializerBase<string>
        {
            public override string Deserialize(BsonDeserializationContext context, BsonDeserializationArgs args)
            {
                var type = context.Reader.GetCurrentBsonType();
                
                if (type == BsonType.String)
                {
                    return context.Reader.ReadString();
                }
                else if (type == BsonType.Int32)
                {
                    // Konvertuj int u string
                    return context.Reader.ReadInt32().ToString();
                }
                else if (type == BsonType.Double)
                {
                    // Konvertuj double u string
                    return context.Reader.ReadDouble().ToString();
                }
                
                return string.Empty;
            }

            public override void Serialize(BsonSerializationContext context, BsonSerializationArgs args, string value)
            {
                context.Writer.WriteString(value);
            }
        }

        [BsonIgnoreExtraElements]
        public class TipUlaznice
        {
            [JsonPropertyName("tip")]
            public string Tip { get; set; } = string.Empty;
            
            [JsonPropertyName("bundleKarta")]
            public BundleKarta? BundleKarta { get; set; }
            
            [JsonPropertyName("dnevneKarte")]
            public List<DnevnaKarta> DnevneKarte { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class BundleKarta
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
        public class DnevnaKarta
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
            [BsonRepresentation(BsonType.ObjectId)]
            public string? IdEventa { get; set; }  // Dodao ovo polje 
              
            public DateTime Datum { get; set; }
            public string VremePocetka { get; set; } = string.Empty;
            public string VremeZavrsetka { get; set; } = string.Empty;
            public string Opis { get; set; } = string.Empty;
            public string Naziv { get; set; } = string.Empty;
            public List<string> PrijavljeniDobavljaci { get; set; } = new();
            public List<ResourceRegistration> PrijavljeniResursi { get; set; } = new();
        }

        [BsonIgnoreExtraElements]
        public class ResourceRegistration
        {
            [BsonRepresentation(BsonType.ObjectId)]
            public string ResourceId { get; set; } = string.Empty;
            [BsonRepresentation(BsonType.ObjectId)]
            public string SupplierId { get; set; } = string.Empty;
        }
        
        [BsonIgnoreExtraElements]
        public class PromoKodInfo
        {
            [JsonPropertyName("naziv")]
            public string Naziv { get; set; } = string.Empty;
            [JsonPropertyName("aktivnost")]
            public bool Aktivnost { get; set; }
            [JsonPropertyName("datumDo")]
            public DateTime DatumDo { get; set; }
            [JsonPropertyName("popust")]
            public decimal Popust { get; set; }
            [JsonPropertyName("tipPopusta")]
            public string TipPopusta { get; set; } = string.Empty; // "percent" ili "fixed"
            [JsonPropertyName("maxIskoriscenja")]
            public int MaxIskoriscenja { get; set; }
            [JsonPropertyName("brIskoriscenih")]
            public int BrIskoriscenih { get; set; } = 0;
        }
    }
}