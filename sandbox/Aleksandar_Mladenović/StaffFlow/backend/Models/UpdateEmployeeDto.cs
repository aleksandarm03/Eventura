namespace Demo.Models
{
    public class UpdateEmployeeDto
    {
        public string? FullName { get; set; }
        public string? Position { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }

        public DateOnly Date { get; set; }

        public string Salary { get; set; }
    }
}
