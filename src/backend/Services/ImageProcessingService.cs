using System;
using System.IO;
using System.Threading.Tasks;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;
using Microsoft.AspNetCore.Http;

namespace Eventura.API.Services
{
    public class ImageProcessingService
    {
        public async Task<string> CompressAndConvertToBase64Async(IFormFile file, int maxWidth = 1600, int quality = 80)
        {
            if (file == null || file.Length == 0)
                throw new System.ArgumentException("Fajl nije validan");

            // Proveri veličinu fajla (10MB limit)
            const long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB u bajtovima
            if (file.Length > MAX_FILE_SIZE)
                throw new System.ArgumentException($"Fajl je prevelik. Maksimalna veličina je 10MB, a vaš fajl je {file.Length / (1024 * 1024):F1}MB");

            using var inputStream = file.OpenReadStream();
            using var image = await Image.LoadAsync(inputStream);

            // Smanji dimenzije ako je potrebno
            if (image.Width > maxWidth)
            {
                var ratio = (double)maxWidth / image.Width;
                var newHeight = (int)(image.Height * ratio);
                image.Mutate(x => x.Resize(maxWidth, newHeight));
            }

            // Kompresuj i konvertuj u memorijski stream
            var encoder = new JpegEncoder { Quality = quality };
            using var ms = new MemoryStream();
            await image.SaveAsJpegAsync(ms, encoder);
            var bytes = ms.ToArray();
            return System.Convert.ToBase64String(bytes);
        }

        public async Task<string> ScaleBase64ImageAsync(string base64Image, int maxWidth = 400, int maxHeight = 400, int quality = 80)
        {
            if (string.IsNullOrEmpty(base64Image))
                throw new System.ArgumentException("Base64 string slike nije validan");

            // Ukloni data:image/jpeg;base64, prefix ako postoji
            var cleanBase64 = base64Image;
            if (base64Image.Contains(","))
            {
                cleanBase64 = base64Image.Split(',')[1];
            }

            // Konvertuj base64 u bytes
            var imageBytes = System.Convert.FromBase64String(cleanBase64);
            
            using var ms = new MemoryStream(imageBytes);
            using var image = await Image.LoadAsync(ms);

            // Smanji dimenzije ako je potrebno
            if (image.Width > maxWidth || image.Height > maxHeight)
            {
                var ratio = Math.Min((double)maxWidth / image.Width, (double)maxHeight / image.Height);
                var newWidth = (int)(image.Width * ratio);
                var newHeight = (int)(image.Height * ratio);
                image.Mutate(x => x.Resize(newWidth, newHeight));
            }

            // Kompresuj i konvertuj u memorijski stream
            var encoder = new JpegEncoder { Quality = quality };
            using var outputMs = new MemoryStream();
            await image.SaveAsJpegAsync(outputMs, encoder);
            var outputBytes = outputMs.ToArray();
            return System.Convert.ToBase64String(outputBytes);
        }
    }
} 