import React, { useState } from "react";
import axios from "axios";

function AddContact({ onAdd, onCancel }) {
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [telefon, setTelefon] = useState("");
  const [email, setEmail] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const newContact = { ime, prezime, telefon, email };
      const response = await axios.post("http://localhost:5280/api/contacts", newContact);
      onAdd(response.data);
      setIme("");
      setPrezime("");
      setTelefon("");
      setEmail("");
    } catch (error) {
      console.error("Greška pri dodavanju kontakta:", error);
      alert("Greška pri dodavanju kontakta");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginBottom: "20px",
        maxWidth: "600px", 
        padding: "20px",
      }}
    >
      <h3>Dodaj novi kontakt</h3>

      <input
        type="text"
        placeholder="Ime"
        value={ime}
        onChange={(e) => setIme(e.target.value)}
        required
        style={{
          display: "block",
          marginBottom: "10px",
          width: "95%", 
          padding: "8px",
        }}
      />
      <input
        type="text"
        placeholder="Prezime"
        value={prezime}
        onChange={(e) => setPrezime(e.target.value)}
        required
        style={{
          display: "block",
          marginBottom: "10px",
          width: "95%",
          padding: "8px",
        }}
      />
      <input
        type="text"
        placeholder="Telefon"
        value={telefon}
        onChange={(e) => setTelefon(e.target.value)}
        required
        style={{
          display: "block",
          marginBottom: "10px",
          width: "95%",
          padding: "8px",
        }}
      />
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        style={{
          display: "block",
          marginBottom: "10px",
          width: "95%",
          padding: "8px",
        }}
      />

      <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
        <button type="submit">Dodaj</button>
        <button type="button" onClick={onCancel}>Otkaži</button>
      </div>
    </form>
  );
}

export default AddContact;
