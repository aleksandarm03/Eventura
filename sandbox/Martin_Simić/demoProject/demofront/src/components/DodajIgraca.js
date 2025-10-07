import React, { useState } from "react";

function DodajIgraca() {
  const [ime, setIme] = useState("");
  const [prezime, setPrezime] = useState("");
  const [pozicija, setPozicija] = useState("");
  const [broj, setBroj] = useState("");
  const [godine, setGodine] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const noviIgrac = {
      ime,
      prezime,
      pozicija,
      broj: parseInt(broj),
      godine: parseInt(godine),
    };

    try {
      const response = await fetch("https://localhost:7266/api/igraci", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(noviIgrac),
      });

      if (response.ok) {
        setMessage("Igrač uspešno dodat!");
        setIme("");
        setPrezime("");
        setPozicija("");
        setBroj("");
        setGodine("");
      } else {
        setMessage("Greška prilikom dodavanja igrača.");
      }
    } catch (error) {
      console.error("Greška:", error);
      setMessage("Greška prilikom dodavanja igrača.");
    }
  };

  return (
    <div>
      <h2>Dodaj novog igrača</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Ime: </label>
          <input
            type="text"
            value={ime}
            onChange={(e) => setIme(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Prezime: </label>
          <input
            type="text"
            value={prezime}
            onChange={(e) => setPrezime(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Pozicija: </label>
          <input
            type="text"
            value={pozicija}
            onChange={(e) => setPozicija(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Broj: </label>
          <input
            type="number"
            value={broj}
            onChange={(e) => setBroj(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Godine: </label>
          <input
            type="number"
            value={godine}
            onChange={(e) => setGodine(e.target.value)}
            required
          />
        </div>
        <button type="submit">Dodaj igrača</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

export default DodajIgraca;