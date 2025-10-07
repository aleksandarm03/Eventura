using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Eventura.API.DTOs;
using System.Collections.Generic;
using Eventura.API.Services;
using System.Linq;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace Eventura.API.Controllers
{
    
    [ApiController]
    [Route("api/upload")]
    [Authorize(AuthenticationSchemes = "Bearer")]
    public class UploadController : ControllerBase
    {
        private readonly ImageProcessingService _imageProcessingService;

        public UploadController(ImageProcessingService imageProcessingService)
        {
            _imageProcessingService = imageProcessingService;
        }

        
        [HttpPost("images")]
        [EnableRateLimiting("Uploads")]
        public async Task<IActionResult> UploadImages([FromForm] UploadImageDto dto)
        {
            var files = dto.Files;
            if (files == null || files.Count == 0)
                return BadRequest(new { message = "Nijedna slika nije prosleđena." });

            // Proveri veličinu fajlova (10MB limit)
            const long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB u bajtovima
            var oversizedFiles = files.Where(f => f.Length > MAX_FILE_SIZE).ToList();
            
            if (oversizedFiles.Count > 0)
            {
                var fileNames = string.Join(", ", oversizedFiles.Select(f => f.FileName));
                return BadRequest(new { message = $"Sledeći fajlovi su preveliki (maksimalno 10MB): {fileNames}" });
            }

            var base64Images = new List<string>();
            foreach (var file in files)
            {
                if (file == null || file.Length == 0)
                    continue;
                try
                {
                    var base64 = await _imageProcessingService.CompressAndConvertToBase64Async(file);
                    base64Images.Add(base64);
                }
                catch (System.Exception ex)
                {
                    // Možeš logovati grešku ili nastaviti sa sledećom slikom
                    return BadRequest(new { message = $"Greška pri obradi fajla {file.FileName}: {ex.Message}" });
                }
            }
            if (base64Images.Count == 0)
                return StatusCode(500, new { message = "Nijedna slika nije uspešno obrađena." });
            return Ok(new { base64Images });
        }

        [HttpPost("scale-image")]
        [EnableRateLimiting("Images")]
        public async Task<IActionResult> ScaleImage([FromBody] ScaleImageRequest request)
        {
            if (string.IsNullOrEmpty(request.ImageData))
                return BadRequest(new { message = "Slika nije prosleđena." });

            try
            {
                var scaledImage = await _imageProcessingService.ScaleBase64ImageAsync(
                    request.ImageData, 
                    request.MaxWidth, 
                    request.MaxHeight, 
                    request.Quality
                );
                return Ok(new { scaledImage });
            }
            catch (System.Exception ex)
            {
                return StatusCode(500, new { message = "Greška pri obradi slike." });
            }
        }
    }
} 