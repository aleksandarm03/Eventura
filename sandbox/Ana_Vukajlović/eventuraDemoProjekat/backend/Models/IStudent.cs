namespace eventuraDemoProjekat.Models
{
    public interface IStudent
    {
        string StudentCoursesCollectionName { get; set; }
        string ConnectionString { get; set; }
        string DatabaseName { get; set; }
    }
}

