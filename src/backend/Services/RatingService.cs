using Eventura.API.Models;
using MongoDB.Driver;

namespace Eventura.API.Services
{
    public class RatingService
    {
        private readonly IMongoCollection<Rating> _ratings;

        public RatingService(IMongoDatabase database)
        {
            _ratings = database.GetCollection<Rating>("Ratings");
        }

        public async Task<Rating?> GetByUserIdAsync(string userId)
        {
            return await _ratings.Find(r => r.UserId == userId).FirstOrDefaultAsync();
        }

        public async Task<Rating> AddOrUpdateAsync(string userId, int value)
        {
            var filter = Builders<Rating>.Filter.Eq(r => r.UserId, userId);
            var update = Builders<Rating>.Update
                .Set(r => r.Value, value)
                .Set(r => r.Date, DateTime.UtcNow);
            var options = new FindOneAndUpdateOptions<Rating> { IsUpsert = true, ReturnDocument = ReturnDocument.After };
            return await _ratings.FindOneAndUpdateAsync(filter, update, options);
        }

        public async Task<double> GetAverageAsync()
        {
            var ratings = await _ratings.Find(_ => true).ToListAsync();
            if (ratings.Count == 0) return 0;
            return ratings.Average(r => r.Value);
        }

        public async Task DeleteByUserIdAsync(string userId)
        {
            await _ratings.DeleteOneAsync(r => r.UserId == userId);
        }

        public async Task<int> GetCountAsync()
        {
            return (int)await _ratings.CountDocumentsAsync(_ => true);
        }
    }
} 