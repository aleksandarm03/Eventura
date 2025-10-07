using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace imenik_backend.Models
{
    public class Contact
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; } = string.Empty;

        [BsonElement("ime")]
        public string Ime { get; set; } = string.Empty;

        [BsonElement("prezime")]
        public string Prezime { get; set; } = string.Empty;

        [BsonElement("telefon")]
        public string Telefon { get; set; } = string.Empty;

        [BsonElement("email")]
        public string Email { get; set; } = string.Empty;
    }
}
