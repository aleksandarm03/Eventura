import React, { useState } from "react";

function UpdateIgrac() {
  const [id, setId] = useState("");
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [pozicija, setPozicija] = useState("");
  const [broj, setBroj] = useState("");
  const [godine, setGodine] = useState("");
  const [message, setMessage] = useState("");

  const handleUpdate = async (e) => {
    e.preventDefault();

    const igracZaUpdate = {
      id,    // možeš izostaviti ili koristiti samo ime u JSON-u u zavisnosti od backend modela
      ime,
      prezime,
      pozicija,
      broj: parseInt(broj),
      godine: parseInt(godine),
    };

    try {
      const response = await fetch(`https://localhost:7266/api/igraci/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(igracZaUpdate),
      });

      if (response.ok) {
        setMessage("Igrač uspešno ažuriran!");
      } else {
        setMessage("Greška prilikom ažuriranja igrača.");
      }
    } catch (error) {
      console.error("Greška:", error);
      setMessage("Greška prilikom ažuriranja igrača.");
    }
  };

  return (
    <div>
      <h2>Ažuriraj igrača</h2>
      <form onSubmit={handleUpdate}>
        <div>
          <label>ID igrača (ObjectId): </label>
          <input
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Ime: </label>
          <input
            type="text"
            value={ime}
            onChange={(e) => setIme(e.target.value)}
          />
        </div>
        <div>
          <label>Prezime: </label>
          <input
            type="text"
            value={prezime}
            onChange={(e) => setPrezime(e.target.value)}
          />
        </div>
        <div>
          <label>Pozicija: </label>
          <input
            type="text"
            value={pozicija}
            onChange={(e) => setPozicija(e.target.value)}
          />
        </div>
        <div>
          <label>Broj: </label>
          <input
            type="number"
            value={broj}
            onChange={(e) => setBroj(e.target.value)}
          />
        </div>
        <div>
          <label>Godine: </label>
          <input
            type="number"
            value={godine}
            onChange={(e) => setGodine(e.target.value)}
          />
        </div>
        <button type="submit">Ažuriraj igrača</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

export default UpdateIgrac;