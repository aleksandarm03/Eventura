import { useEffect, useState } from 'react';
import { getZadaci, dodajZadatak, obrisiZadatak, izmeniZadatak } from './todo';

function App() {
  const [zadaci, setZadaci] = useState([]);
  const [noviZadatak, setNoviZadatak] = useState('');

  useEffect(() => {
    getZadaci().then(setZadaci).catch(console.error);
  }, []);

  const handleDodaj = async () => {
    if (!noviZadatak.trim()) return;
    const dodat = await dodajZadatak({ title: noviZadatak, isDone: false });
    setZadaci([...zadaci, dodat]);
    setNoviZadatak('');
  };

  const handleObrisi = async (id) => {
    await obrisiZadatak(id);
    setZadaci(zadaci.filter(z => z.id !== id));
  };

  const handleToggle = async (id) => {
    const zadatak = zadaci.find(z => z.id === id);
    const izmenjen = { ...zadatak, isDone: !zadatak.isDone };
    await izmeniZadatak(id, izmenjen);
    setZadaci(zadaci.map(z => z.id === id ? izmenjen : z));
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>ToDo Lista</h1>
      <input
        value={noviZadatak}
        onChange={e => setNoviZadatak(e.target.value)}
        placeholder="Novi zadatak"
      />
      <button onClick={handleDodaj}>Dodaj</button>

      <ul>
        {zadaci.map(z => (
          <li key={z.id}>
            <input
              type="checkbox"
              checked={z.isDone}
              onChange={() => handleToggle(z.id)}
            />
            {z.title}
            <button onClick={() => handleObrisi(z.id)}>Obriši</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;