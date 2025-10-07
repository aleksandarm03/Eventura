using MongoDB.Driver;
using ToDoApi.Models;

namespace ToDoApi.Services
{
    public class ToDoService
    {
        private readonly IMongoCollection<ToDoItem> _toDoCollection;

        public ToDoService(ToDoDatabaseSettings settings)
        {
            var client = new MongoClient(settings.ConnectionString);
            var database = client.GetDatabase(settings.DatabaseName);
            _toDoCollection = database.GetCollection<ToDoItem>(settings.CollectionName);
        }

        public async Task<List<ToDoItem>> GetAsync() =>
            await _toDoCollection.Find(_ => true).ToListAsync();

        public async Task<ToDoItem?> GetAsync(string id) =>
            await _toDoCollection.Find(x => x.Id == id).FirstOrDefaultAsync();

        public async Task CreateAsync(ToDoItem newItem) =>
            await _toDoCollection.InsertOneAsync(newItem);

        public async Task UpdateAsync(string id, ToDoItem updatedItem) =>
            await _toDoCollection.ReplaceOneAsync(x => x.Id == id, updatedItem);

        public async Task DeleteAsync(string id) =>
            await _toDoCollection.DeleteOneAsync(x => x.Id == id);
    }
}
