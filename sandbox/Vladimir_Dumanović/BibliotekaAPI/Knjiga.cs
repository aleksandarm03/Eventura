using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace BibliotekaAPI.Models;

public class Knjiga
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("naslov")]
    public string Naslov { get; set; } = null;
    [BsonElement("autor")]
    public string Autor { get; set; } = null;

    [BsonElement("godina")]
    public int Godina { get; set; }
}