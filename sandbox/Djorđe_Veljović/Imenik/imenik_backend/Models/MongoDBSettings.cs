namespace imenik_backend.Models
{
    public class MongoDBSettings
    {
        public string ConnectionString { get; set; } = null!;
        public string DatabaseName { get; set; } = null!;
        public string ContactsCollectionName { get; set; } = null!;
    }
}
