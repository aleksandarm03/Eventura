import React, { useState } from "react";

function DeleteIgrac() {
  const [id, setId] = useState("");
  const [message, setMessage] = useState("");

  const handleDelete = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`https://localhost:7266/api/igraci/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setMessage("Igrač uspešno obrisan.");
      } else {
        setMessage("Greška prilikom brisanja igrača.");
      }
    } catch (error) {
      console.error("Greška:", error);
      setMessage("Greška prilikom brisanja igrača.");
    }
  };

  return (
    <div>
      <h2>Obriši igrača</h2>
      <form onSubmit={handleDelete}>
        <div>
          <label>ID igrača (ObjectId): </label>
          <input
            type="text"
            value={id}
            onChange={(e) => setId(e.target.value)}
            required
          />
        </div>
        <button type="submit">Obriši</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

export default DeleteIgrac;