import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEmployeeById, deleteEmployee } from '../api/employees';
import './styles/EmployeeDetails.css';

function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const data = await getEmployeeById(id);
        setEmployee(data);
      } catch (err) {
        setError("Došlo je do greške pri učitavanju podataka zaposlenog");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployee();
  }, [id]);

  const handleDelete = async () => {
    if (window.confirm("Da li ste sigurni da želite da obrišete ovog zaposlenog?")) {
      try {
        await deleteEmployee(id);
        navigate('/', { state: { message: 'Zaposleni uspešno obrisan' } });
      } catch (err) {
        setError("Došlo je do greške pri brisanju zaposlenog");
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Učitavanje podataka...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <button onClick={() => navigate('/employees')} className="back-button">
          &larr; Nazad na listu zaposlenih
        </button>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="not-found-container">
        <h2>Zaposleni nije pronađen</h2>
        <p>Zaposleni sa ID-om {id} ne postoji u sistemu.</p>
        <button onClick={() => navigate('/')} className="back-button">
          &larr; Nazad na listu zaposlenih
        </button>
      </div>
    );
  }

  return (
    <div className="employee-details-container">
      <div className="employee-header">
        <h2>Detalji Zaposlenog</h2>
        <div className="employee-actions">
          <button 
            onClick={() => navigate(`/edit/${id}`)} 
            className="edit-button"
          >
            Izmeni
          </button>
          <button 
            onClick={handleDelete}
            className="delete-button"
          >
            Obriši
          </button>
          <button 
            onClick={() => navigate('/')} 
            className="back-button"
          >
            &larr; Nazad
          </button>
        </div>
      </div>

      <div className="employee-card">
        <div className="employee-avatar">
          <span>{employee.fullName}</span>
        </div>

        <div className="employee-info">
          <div className="info-section">
            <h3>ID: {employee.id}</h3>
            <p  className="position"><span>Pozicija:</span> {employee.position}</p>
          </div>

          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Email:</span>
              <span className="info-value">
                <a href={`mailto:${employee.email}`}>{employee.email}</a>
              </span>
            </div>

            <div className="info-item">
              <span className="info-label">Telefon:</span>
              <span className="info-value">
                <a href={`tel:${employee.phone}`}>{employee.phone}</a>
              </span>
            </div>

            {employee.department && (
              <div className="info-item">
                <span className="info-label">Departman:</span>
                <span className="info-value">{employee.department}</span>
              </div>
            )}

            {employee.date && (
              <div className="info-item">
                <span className="info-label">Datum zaposlenja:</span>
                <span className="info-value">
                  {new Date(employee.date).toLocaleDateString()}
                </span>
              </div>
            )}

            {employee.salary && (
              <div className="info-item">
                <span className="info-label">Plata:</span>
                <span className="info-value">
                  {new Intl.NumberFormat('sr-RS', {
                    style: 'currency',
                    currency: 'RSD'
                  }).format(employee.salary)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EmployeeDetails;