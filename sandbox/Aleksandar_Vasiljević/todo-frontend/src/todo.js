const API_URL = 'http://localhost:5216/api/todo';

export const getZadaci = async () => {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Greska pri dohvatanju zadataka");
    return await res.json();
};

export const dodajZadatak = async (zadatak) => {
    const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(zadatak)
    });
    if (!res.ok) throw new Error("Greska pri dodavanju zadatka");
    return await res.json();
};

export const obrisiZadatak = async (id) => {
    const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
    });
    if (!res.ok) throw new Error("Greska pri brisanju zadatka");
};

export const izmeniZadatak = async (id, noviZadatak) => {
    const res = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(noviZadatak)
    });
    if (!res.ok) throw new Error("Greska pri izmeni zadatka");
};