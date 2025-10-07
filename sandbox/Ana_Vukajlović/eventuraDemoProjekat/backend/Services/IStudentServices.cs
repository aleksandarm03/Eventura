using eventuraDemoProjekat.Models;

namespace eventuraDemoProjekat.Services
{
    public interface IStudentServices
    {
        List<Student> Get();
        Student Get(string id);
        Student Create(Student student);
        void Update(string id, Student student);
        void Remove(string id);

    }
}
