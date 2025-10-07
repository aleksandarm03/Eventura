

import React, { useState, useEffect } from "react";

export default function StudentList() {
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    id: "",
    ime: "",
    prezime: "",
    indeks: "",
    godine: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const API_URL = "https://localhost:7176/api/students";

  // Učitaj studente sa backend-a
  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error("Greška pri učitavanju studenata");
      const data = await response.json();
      setStudents(data);
    } catch (error) {
      alert(error.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Dodaj novog studenta
  const handleAdd = async (e) => {
    e.preventDefault();
    if (
      !formData.ime.trim() ||
      !formData.prezime.trim() ||
      !formData.indeks.trim() ||
      formData.godine === "" ||
      isNaN(formData.godine)
    ) {
      return alert("Molim popunite sva polja ispravno.");
    }

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ime: formData.ime.trim(),
          prezime: formData.prezime.trim(),
          indeks: formData.indeks.trim(),
          godine: Number(formData.godine),
        }),
      });
      if (!response.ok) throw new Error("Greška pri dodavanju studenta");
      const noviStudent = await response.json();
      setStudents((prev) => [...prev, noviStudent]);
      setFormData({ id: "", ime: "", prezime: "", indeks: "", godine: "" });
    } catch (error) {
      alert(error.message);
    }
  };

  // Izmeni studenta
  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_URL}/${formData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ime: formData.ime.trim(),
          prezime: formData.prezime.trim(),
          indeks: formData.indeks.trim(),
          godine: Number(formData.godine),
        }),
      });
      if (!response.ok) throw new Error("Greška pri izmeni studenta");
      setStudents((prev) =>
        prev.map((s) =>
          s.id === formData.id
            ? { ...formData, godine: Number(formData.godine) }
            : s
        )
      );
      setIsEditing(false);
      setFormData({ id: "", ime: "", prezime: "", indeks: "", godine: "" });
    } catch (error) {
      alert(error.message);
    }
  };

  // Obrisi studenta
  const handleDelete = async (id) => {
    if (!window.confirm("Da li si sigurna da želiš da obrišeš studenta?")) return;
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Greška pri brisanju studenta");
      setStudents((prev) => prev.filter((s) => s.id !== id));
    } catch (error) {
      alert(error.message);
    }
  };

  // Postavi podatke za izmenu u formu
  const handleEdit = (student) => {
    setIsEditing(true);
    setFormData(student);
  };

  return (
    <div>
      <form
        onSubmit={isEditing ? handleUpdate : handleAdd}
        style={styles.form}
        autoComplete="off"
      >
        <input
          style={styles.input}
          type="text"
          name="ime"
          placeholder="Ime"
          value={formData.ime}
          onChange={handleChange}
        />
        <input
          style={styles.input}
          type="text"
          name="prezime"
          placeholder="Prezime"
          value={formData.prezime}
          onChange={handleChange}
        />
        <input
          style={styles.input}
          type="text"
          name="indeks"
          placeholder="Indeks"
          value={formData.indeks}
          onChange={handleChange}
        />
        <input
          style={styles.input}
          type="number"
          name="godine"
          placeholder="Godine"
          value={formData.godine}
          onChange={handleChange}
          min={0}
        />
        <button type="submit" style={styles.button}>
          {isEditing ? "Sačuvaj izmene" : "Dodaj studenta"}
        </button>
        {isEditing && (
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setFormData({ id: "", ime: "", prezime: "", indeks: "", godine: "" });
            }}
            style={{ ...styles.button, backgroundColor: "#aaa", marginLeft: 8 }}
          >
            Otkaži
          </button>
        )}
      </form>

      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Ime</th>
            <th style={styles.th}>Prezime</th>
            <th style={styles.th}>Indeks</th>
            <th style={styles.th}>Godine</th>
            <th style={styles.th}>Akcije</th>
          </tr>
        </thead>
        <tbody>
          {students.length === 0 ? (
            <tr>
              <td colSpan="5" style={{ textAlign: "center", padding: 16 }}>
                Nema studenata za prikaz.
              </td>
            </tr>
          ) : (
            students.map((student) => (
              <tr key={student.id}>
                <td style={styles.td}>{student.ime}</td>
                <td style={styles.td}>{student.prezime}</td>
                <td style={styles.td}>{student.indeks}</td>
                <td style={styles.td}>{student.godine}</td>
                <td style={styles.td}>
                  <button
                    onClick={() => handleEdit(student)}
                    style={{ ...styles.actionButton, backgroundColor: "#4caf50" }}
                    title="Izmeni"
                  >
                    Update
                  </button>
                  <button
                    onClick={() => handleDelete(student.id)}
                    style={{ ...styles.actionButton, backgroundColor: "#f44336" }}
                    title="Obriši"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  form: {
    marginBottom: 24,
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "center",
  },
  input: {
    padding: "8px 12px",
    fontSize: 16,
    borderRadius: 4,
    border: "1px solid #ccc",
    flexGrow: 1,
    minWidth: 120,
  },
  button: {
    padding: "10px 16px",
    fontSize: 16,
    borderRadius: 4,
    border: "none",
    backgroundColor: "#007bff",
    color: "white",
    cursor: "pointer",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    borderBottom: "2px solid #ddd",
    padding: 12,
    textAlign: "left",
    backgroundColor: "#f2f2f2",
  },
  td: {
    borderBottom: "1px solid #ddd",
    padding: 12,
  },
  actionButton: {
    marginRight: 8,
    padding: "6px 12px",
    border: "none",
    borderRadius: 4,
    color: "white",
    cursor: "pointer",
    fontSize: 14,
  },
};

