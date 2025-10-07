import React, { useState} from "react";
import axios from "axios";

function UpdateContact({ contact, onUpdated, onCancel }) {
  const [ime, setIme] = useState(contact.ime);
  const [prezime, setPrezime] = useState(contact.prezime);
  const [telefon, setTelefon] = useState(contact.telefon);
  const [email, setEmail] = useState(contact.email);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.put(`http://localhost:5280/api/contacts/${contact.id}`, {
        ime,
        prezime,
        telefon,
        email,
      });
      onUpdated();
    } catch (error) {
      console.error("Greška pri ažuriranju kontakta:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h3>Izmeni kontakt</h3>
      <input
        type="text"
        placeholder="Ime"
        value={ime}
        onChange={(e) => setIme(e.target.value)}
        required
      />
      <input
        type="text"
        placeholder="Prezime"
        value={prezime}
        onChange={(e) => setPrezime(e.target.value)}
        required
      />
      <input
        type="text"
        placeholder="Telefon"
        value={telefon}
        onChange={(e) => setTelefon(e.target.value)}
        required
      />
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <button type="submit">Sačuvaj</button>
      <button type="button" onClick={onCancel}>Otkaži</button>
    </form>
  );
}

export default UpdateContact;
