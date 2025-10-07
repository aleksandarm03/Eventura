import React from "react";
import axios from "axios";

function DeleteContact({ id, onDeleted }) {
  const handleDelete = async () => {
    if (window.confirm("Da li ste sigurni da želite da obrišete ovaj kontakt?")) {
      try {
        await axios.delete(`http://localhost:5280/api/contacts/${id}`);
        onDeleted();
      } catch (error) {
        console.error("Greška pri brisanju kontakta:", error);
      }
    }
  };

  return (
    <button onClick={handleDelete} style={{color: "red"}}>
      Obriši
    </button>
  );
}

export default DeleteContact;
