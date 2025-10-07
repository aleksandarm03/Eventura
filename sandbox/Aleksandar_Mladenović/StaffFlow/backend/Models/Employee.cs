using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Demo.Models
{
    public class Employee
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        public string FullName { get; set; }
        public string Position { get; set; }
        public string Email { get; set; }
        public string Phone { get; set; }
        public DateOnly Date { get; set; }

        public string Salary { get; set; }


    }
}
