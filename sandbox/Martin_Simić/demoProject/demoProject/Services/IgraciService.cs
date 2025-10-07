using demoProject.Models;
using MongoDB.Driver;
using System.Collections.Generic;


namespace demoProject.Services
{
    public class IgraciService
    {
        private readonly IMongoCollection<Igrac> _igraci;

        public IgraciService()
        {
            var konekcioniString = "mongodb://localhost:27017";

            var client = new MongoClient(konekcioniString);

            var baza = client.GetDatabase("mojaBaza");
            _igraci = baza.GetCollection<Igrac>("igraci");
        }

        public List<Igrac> Get() =>
            _igraci.Find(igrac => true).ToList();

        public Igrac Get(string id) =>
            _igraci.Find(igrac => igrac.ID == id).FirstOrDefault();

        public Igrac Create(Igrac igrac)
        {
            _igraci.InsertOne(igrac);
            return igrac;
        }

        public void Update(string id, Igrac noviIgrac) =>
            _igraci.ReplaceOne(igrac => igrac.ID == id, noviIgrac);

        public void Remove(string id) =>
            _igraci.DeleteOne(igrac => igrac.ID == id);
    }
}
