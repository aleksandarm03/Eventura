using Demo.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace Demo.Services
{
    public class EmployeeService
    {
        private readonly IMongoCollection<Employee> _employees;

        public EmployeeService(IConfiguration config)
        {
            var client = new MongoClient(config["EmployeeDatabaseSettings:ConnectionString"]);
            var database = client.GetDatabase(config["EmployeeDatabaseSettings:DatabaseName"]);
            _employees = database.GetCollection<Employee>(config["EmployeeDatabaseSettings:EmployeesCollectionName"]);
        }

        public async Task<List<Employee>> GetAsync() => await _employees.Find(emp => true).ToListAsync();

        public async Task<Employee> GetByIdAsync(string id) => 
            await _employees.Find(emp => emp.Id == id).FirstOrDefaultAsync();

        public async Task CreateAsync(Employee emp) => 
            await _employees.InsertOneAsync(emp);

        public async Task UpdateAsync(string id, Employee empIn) =>
            await _employees.ReplaceOneAsync(emp => emp.Id == id, empIn);

        public async Task DeleteAsync(string id) => 
            await _employees.DeleteOneAsync(emp => emp.Id == id);
    }
}
