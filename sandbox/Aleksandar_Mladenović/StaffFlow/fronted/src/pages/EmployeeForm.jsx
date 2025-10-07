import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createEmployee, getEmployeeById, updateEmployee } from "../api/employees";
import './styles/EmployeeForm.css';

export default function EmployeeForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    position: "",
    email: "",
    phone: "",
    date: null,
    salary: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (id) {
      setLoading(true);
      getEmployeeById(id)
        .then((data) => setFormData(data))
        .catch(() => setError("Ne mogu da učitam podatke zaposlenog"))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.fullName || !formData.position || !formData.email || !formData.phone || !formData.salary) {
      setError("Sva obavezna polja moraju biti popunjena");
      return;
    }

    try {
      setLoading(true);
      if (id) {
        await updateEmployee(id, formData);
        setSuccess("Podaci zaposlenog uspešno ažurirani");
      } else {
        await createEmployee(formData);
        setSuccess("Zaposleni uspešno dodat");
      }
      
      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      setError(err.message || "Greška prilikom čuvanja podataka");
    } finally {
      setLoading(false);
    }
  };

  if (loading && !id) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Učitavanje...</p>
      </div>
    );
  }

  return (
    <div className="form-container">
      <div className="form-header">
        <h2>{id ? "Izmeni Zaposlenog" : "Dodaj Novog Zaposlenog"}</h2>
        <button 
          onClick={() => navigate("/ ")} 
          className="back-button"
        >
          &larr; Nazad na listu
        </button>
      </div>

      <div className="form-card">
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Ime i Prezime *</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="form-input"
              placeholder="Unesite ime i prezime"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Pozicija *</label>
            <input
              type="text"
              name="position"
              value={formData.position}
              onChange={handleChange}
              className="form-input"
              placeholder="Unesite poziciju"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              placeholder="Unesite email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Telefon *</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="form-input"
              placeholder="Unesite telefon"
              required
            />
          </div>

        

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Datum Zaposlenja</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Plata</label>
              <input
                type="number"
                name="salary"
                value={formData.salary}
                onChange={handleChange}
                className="form-input"
                placeholder="Unesite iznos"
                min="0"
                step="100"
              />
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? (
                <span className="button-spinner"></span>
              ) : id ? (
                "Sačuvaj Izmene"
              ) : (
                "Dodaj Zaposlenog"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}