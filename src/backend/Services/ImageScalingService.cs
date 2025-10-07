using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using MongoDB.Driver;
using Eventura.API.Models;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing.Processors.Transforms;

namespace Eventura.API.Services
{
    public class ImageScalingService
    {
        private readonly IMongoCollection<ImageCache> _cacheCollection;
        private readonly ITimeService _timeService;
        
        // Maksimalne dimenzije za skaliranje
        private const int MAX_WIDTH = 800;
        private const int MAX_HEIGHT = 600;
        private const int JPEG_QUALITY = 85; // Povećan kvalitet
        
        public ImageScalingService(IMongoDatabase database, ITimeService timeService)
        {
            _cacheCollection = database.GetCollection<ImageCache>("ImageCache");
            _timeService = timeService;
        }

        public async Task<string> GetOrCreateScaledImageAsync(string originalBase64, int? maxWidth = null, int? maxHeight = null, string type = "scaled")
        {
            var originalId = GetHash(originalBase64);
            var width = maxWidth ?? MAX_WIDTH;
            var height = maxHeight ?? MAX_HEIGHT;
            
            var cached = await _cacheCollection.Find(x => x.OriginalId == originalId && x.Type == type && x.Width == width && x.Height == height).FirstOrDefaultAsync();
            if (cached != null)
                return cached.Base64;

            // Decode original
            var imageBytes = Convert.FromBase64String(originalBase64);
            using var image = Image.Load(imageBytes);
            
            // Proveri da li slika treba skaliranje
            if (image.Width <= width && image.Height <= height)
            {
                // Ako je slika manja od maksimalnih dimenzija, vrati original
                return originalBase64;
            }
            
            // Izračunaj nove dimenzije zadržavajući aspect ratio
            var (newWidth, newHeight) = CalculateDimensions(image.Width, image.Height, width, height);
            
            // Skaliraj sliku
            image.Mutate(x => x.Resize(newWidth, newHeight, KnownResamplers.Lanczos3));
            
            var encoder = new JpegEncoder { Quality = JPEG_QUALITY };
            using var ms = new System.IO.MemoryStream();
            await image.SaveAsJpegAsync(ms, encoder);
            var scaledBase64 = Convert.ToBase64String(ms.ToArray());

            // Save to cache
            var cacheEntry = new ImageCache
            {
                OriginalId = originalId,
                Type = type,
                Width = width,
                Height = height,
                Base64 = scaledBase64,
                CreatedAt = _timeService.GetCurrentUtcTime()
            };
            await _cacheCollection.InsertOneAsync(cacheEntry);
            return scaledBase64;
        }

        // Nova metoda za vraćanje originalnih slika
        public string GetOriginalImage(string originalBase64)
        {
            return originalBase64;
        }

        private (int width, int height) CalculateDimensions(int originalWidth, int originalHeight, int maxWidth, int maxHeight)
        {
            var ratioX = (double)maxWidth / originalWidth;
            var ratioY = (double)maxHeight / originalHeight;
            var ratio = Math.Min(ratioX, ratioY);
            
            return (
                (int)(originalWidth * ratio),
                (int)(originalHeight * ratio)
            );
        }

        private string GetHash(string input)
        {
            using var sha = SHA256.Create();
            var bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(input));
            return BitConverter.ToString(bytes).Replace("-", "").ToLower();
        }
    }
} 