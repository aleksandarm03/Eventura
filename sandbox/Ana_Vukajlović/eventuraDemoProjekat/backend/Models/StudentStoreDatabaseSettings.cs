namespace eventuraDemoProjekat.Models
{
    public class StudentStoreDatabaseSettings:IStudent
    {
        public string StudentCoursesCollectionName { get; set; } = String.Empty;
        public string ConnectionString { get; set; } = String.Empty;
        public string DatabaseName { get; set; } = String.Empty;
    }
}

