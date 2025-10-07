using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace demoProject.Models
{
    public class Igrac
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string ID { get; set; }

        public string ime { get; set; }
        public string prezime { get; set; }
        public string pozicija { get; set; }
        public int broj { get; set; }
        public int godine { get; set; }
    }
}
