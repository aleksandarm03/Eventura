using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
namespace eventuraDemoProjekat.Models
{
    [BsonIgnoreExtraElements]
    public class Student
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = String.Empty;
        [BsonElement("ime")]
        public string Ime { get; set; } = String.Empty;
        [BsonElement("prezime")]
        public string Prezime { get; set; } = String.Empty;
        [BsonElement("indeks")]
        public string Indeks { get; set; } = String.Empty;

        [BsonElement("godine")]
        public int Godiste { get; set; }

    }
}
