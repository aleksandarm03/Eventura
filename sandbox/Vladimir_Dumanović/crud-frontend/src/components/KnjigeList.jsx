import { useEffect, useState } from "react"
import NovaKnjigaForm from "./NovaKnjigaForm"
import { getKnjige, dodajKnjigu, obrisiKnjigu, izmeniKnjigu } from "../services/KnjigeService"

export default function KnjigeList() {
    const [knjige, setKnjige] = useState([])
    const [knjigaZaIzmenu, setKnjigaZaIzmenu] = useState(null)

    useEffect(() => {
        fetchKnjige()
    }, [])

    const fetchKnjige = async () => {
        const data = await getKnjige()
        setKnjige(data)
    }

    const handleDodajIliIzmeni = async (knjigaPodaci) => {
        if(knjigaZaIzmenu) {
            await izmeniKnjigu(knjigaZaIzmenu.id, knjigaPodaci)
        } else {
            await dodajKnjigu(knjigaPodaci)
        }

        await fetchKnjige()
        setKnjigaZaIzmenu(null)
    }

    const handleIzmenaKlik = (knjiga) => {
        setKnjigaZaIzmenu(knjiga)
    }

    const handleBrisanjeKlik = async (id) => {
        if(window.confirm("Da li ste sigurni da zelite da obrisete ovu knjigu?")) {
            await obrisiKnjigu(id)
            await fetchKnjige()
        }
    }

    return (
        <div>
            <NovaKnjigaForm 
                onDodajKnjigu={handleDodajIliIzmeni}
                knjiga={knjigaZaIzmenu}
                dugmeTekst={knjigaZaIzmenu ? "Izmeni knjigu" : "Dodaj knjigu"}
                onCancel={() => setKnjigaZaIzmenu(null)}
            />
            <ul>
                {knjige.length == 0 && <li>Nema knjiga za prikaz</li>}
                {knjige.map((knjiga) => (
                    <li key={knjiga.id}>
                        <div className="knjiga-info">
                            <strong>{knjiga.naslov}</strong> - {knjiga.autor} ({knjiga.godina})
                        </div>
                        <div className="dugmad">
                            <button onClick={() => handleIzmenaKlik(knjiga)}>Izmeni</button>
                            <button onClick={() => handleBrisanjeKlik(knjiga.id)}>Obrisi</button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    )
}