import React, { useEffect, useState } from "react";

function IgraciList() {
  const [igraci, setIgraci] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://localhost:7266/api/igraci")  // zameni sa tvojim backend URL-om
      .then((response) => {
        if (!response.ok) {
          throw new Error("Greška pri učitavanju igrača");
        }
        return response.json();
      })
      .then((data) => {
        setIgraci(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Greška:", error);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Učitavanje...</div>;

  return (
    <div>
      <h2>Lista Igrača</h2>
      {igraci.length === 0 && <p>Nema dostupnih igrača.</p>}
      <ul>
        {igraci.map((igrac) => (
          <li key={igrac.id}>
            {igrac.ime} {igrac.prezime} - {igrac.pozicija} #{igrac.broj} ({igrac.godine} godina)
          </li>
        ))}
      </ul>
    </div>
  );
}

export default IgraciList;