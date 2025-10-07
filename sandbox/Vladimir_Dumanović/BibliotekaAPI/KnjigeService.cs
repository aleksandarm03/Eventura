using BibliotekaAPI.Models;
using MongoDB.Driver;

namespace BibliotekaAPI.Services;

public class KnjigeService
{
    private readonly IMongoCollection<Knjiga> _knjigeCollection;

    public KnjigeService(IConfiguration configuration)
    {
        var bibliotekaSettings = configuration.GetSection("BibliotekaDatabaseSettings").Get<BibliotekaDatabaseSettings>();

        var mongoClient = new MongoClient(bibliotekaSettings!.ConnectionString);
        var mongoDatabase = mongoClient.GetDatabase(bibliotekaSettings.DatabaseName);

        _knjigeCollection = mongoDatabase.GetCollection<Knjiga>(bibliotekaSettings.KnjigeCollectionName);
    }

    public async Task<List<Knjiga>> GetAsync() =>
        await _knjigeCollection.Find(_ => true).ToListAsync();

    public async Task<Knjiga?> GetAsync(string id) =>
        await _knjigeCollection.Find(x => x.Id == id).FirstOrDefaultAsync();

    public async Task CreateAsync(Knjiga novaKnjiga) =>
        await _knjigeCollection.InsertOneAsync(novaKnjiga);

    public async Task UpdateAsync(string id, Knjiga izmenjenaKnjiga) =>
        await _knjigeCollection.ReplaceOneAsync(x => x.Id == id, izmenjenaKnjiga);

    public async Task DeleteAsync(string id) =>
        await _knjigeCollection.DeleteOneAsync(x => x.Id == id);
}