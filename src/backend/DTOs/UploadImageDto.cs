using Microsoft.AspNetCore.Http;

namespace Eventura.API.DTOs
{
    /// DTO za upload slike (multipart/form-data)
 
    public class UploadImageDto
    {
        /// Slike za otpremanje

        public List<IFormFile> Files { get; set; }
    }
} 