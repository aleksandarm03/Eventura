namespace Eventura.API.DTOs
{
    public class AddAdditionalResourcesRequest
    {
        public required List<string> ResourceIds { get; set; }
        public required List<int> DayIndexes { get; set; }
    }
} 