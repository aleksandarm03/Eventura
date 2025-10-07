import { useEffect, useState } from "react";
import { getEmployees, deleteEmployee } from "../api/employees";
import { Link } from 'react-router-dom';
import './styles/EmployeeList.css';

export default function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getEmployees();
        setEmployees(data);
      } catch (err) {
        setError("Došlo je do greške pri učitavanju zaposlenih");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchEmployees();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Da li ste sigurni da želite da obrišete ovog zaposlenog?")) {
      try {
        await deleteEmployee(id);
        setEmployees(employees.filter((e) => e.id !== id));
      } catch (err) {
        alert("Došlo je do greške pri brisanju zaposlenog");
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="loading">Učitavanje...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="employee-container">
      <div className="employee-header">
        <h1>Lista Zaposlenih</h1>
        <Link to="/create" className="add-button">
          + Dodaj Novog Zaposlenog
        </Link>
      </div>
      
      {employees.length === 0 ? (
        <div className="no-employees">
          <p>Trenutno nema zaposlenih</p>
          <Link to="/employee/create" className="add-button">
            Dodaj prvog zaposlenog
          </Link>
        </div>
      ) : (
        <div className="employee-list">
          {employees.map((emp) => (
            <div key={emp.id} className="employee-card">
              <div className="employee-info">
                <h3>{emp.fullName}</h3>
                <p className="position">{emp.position}</p>
              </div>
              <div className="employee-actions">
                <Link to={`/employee/${emp.id}`} className="details-button">
                  Detalji
                </Link>
                <Link to={`/edit/${emp.id}`} className="edit-button">
                  Izmeni
                </Link>
                <button 
                  onClick={() => handleDelete(emp.id)}
                  className="delete-button"
                >
                  Obriši
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}