namespace Eventura.API.DTOs
{
    /// DTO za skaliranje slike (base64)
    public class ScaleImageRequest
    {
        /// Base64 string slike
        public string ImageData { get; set; }
        
        /// Maksimalna širina
        public int MaxWidth { get; set; } = 400;
        
        /// Maksimalna visina
        public int MaxHeight { get; set; } = 400;
        
        /// Kvalitet JPEG-a (1-100)
        public int Quality { get; set; } = 80;
    }
} 