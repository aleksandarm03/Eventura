import { useState, useEffect } from "react";

export default function NovaKnjigaForm({ onDodajKnjigu, knjiga, dugmeTekst, onCancel }) {
    const [naslov, setNaslov] = useState("")
    const [autor, setAutor] = useState("")
    const [godina, setGodina] = useState("")

    useEffect(() => {
        if(knjiga) {
            setNaslov(knjiga.naslov)
            setAutor(knjiga.autor)
            setGodina(knjiga.godina)
        } else {
            setNaslov("")
            setAutor("")
            setGodina("")
        }
    }, [knjiga])

    const handleSubmit = async (e) => {
        e.preventDefault()

        onDodajKnjigu({
            naslov: naslov,
            autor: autor,
            godina: parseInt(godina)
        })

        if(!knjiga) {
            setNaslov("")
            setAutor("")
            setGodina("")
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <input type="text" placeholder="Naslov knjige" value={naslov} onChange={(e) => setNaslov(e.target.value)} required />

            <input type="text" placeholder="Naziv autora" value={autor} onChange={(e) => setAutor(e.target.value)} required />

            <input type="number" placeholder="Godina izdavanja" value={godina} onChange={(e) => setGodina(e.target.value)} required />

            <button type="submit">{dugmeTekst}</button>
            {knjiga && <button type="button" onClick={onCancel}>Otkazi</button>}
        </form>
    )
}