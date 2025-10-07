using System.Collections.Generic;

namespace Eventura.API.DTOs
{
    public class UpdateEventImagesRequest
    {
        public List<EventDto.EventImageDto> Images { get; set; } = new List<EventDto.EventImageDto>();
    }
}