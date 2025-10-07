import React, { useState, useEffect } from "react";
import { addStudent, updateStudent } from "../services/StudentService";

function StudentForm({ student, onSubmit }) {
  const [formData, setFormData] = useState({ name: "", index: "" });

  useEffect(() => {
    if (student) {
      setFormData({ name: student.name, index: student.index });
    } else {
      setFormData({ name: "", index: "" });
    }
  }, [student]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (student) {
      await updateStudent(student.id, formData);
    } else {
      await addStudent(formData);
    }
    onSubmit();
    setFormData({ name: "", index: "" });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" placeholder="Ime" value={formData.name} onChange={handleChange} />
      <input name="index" placeholder="Broj indeksa" value={formData.index} onChange={handleChange} />
      <button type="submit">{student ? "Izmeni" : "Dodaj"}</button>
    </form>
  );
}

export default StudentForm;