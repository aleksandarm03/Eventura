const API_URL = 'http://localhost:5000/api/knjiga'

export const getKnjige = async() => {
    const response = await fetch(API_URL)
    if(!response.ok) {
        throw new Error("Greska prilikom dohvatanja knjiga.")
    }

    return await response.json()
}

export const dodajKnjigu = async(knjiga) => {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(knjiga),
    })

    if(!response.ok) {
        const errorText = await response.json()
        throw new Error(`Greska prilikom dodavanja knjige: ${errorText}`)
    }

    return await response.json()
}

export const obrisiKnjigu = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
    })

    if(!response.ok) {
        throw new Error("Greska prilikom brisanja knjige.")
    }
}

export const izmeniKnjigu = async (id, izmenjenaKnjiga) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(izmenjenaKnjiga) 
    })

    if(!response.ok) {
        throw new Error("Greska prilikom izmene knjige.")
    }
}