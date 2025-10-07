public class EventFilterRequestDTO
{
    public string? Name { get; set; }
    public List<string>? Location { get; set; }
    public string? LocationAddress { get; set; } // Novo polje za adresu
    public List<string>? Resource { get; set; }
    
    public DateTime? StartDateFrom { get; set; }
    public DateTime? StartDateTo { get; set; }

    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}