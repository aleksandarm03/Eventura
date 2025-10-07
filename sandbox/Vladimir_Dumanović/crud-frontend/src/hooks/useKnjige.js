import { useState, useEffect } from "react";

export default function useKnjige() {
    const [knjige, setKnjige] = useState([])

    useEffect(() => {
        fetchKnjige()
    }, [])

    const fetchKnjige = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/knjige")
            const data = await response.json()
            setKnjige(data)
        } catch (error) {
            console.error("Greska prilikom dohvatanja knjiga", error)
        }
    }

    const dodajKnjigu = async (novaKnjiga) => {
        const response = await fetch("http://localhost:5000/api/knjige", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(novaKnjiga)
        })

        if(!response.ok) {
            throw new Error("Greska prilikom dodavanja knjige")
        }

        const dodataKnjiga = await response.json()
        setKnjige((prev) => [...prev, dodataKnjiga])

        await fetchKnjige() // ovo sam dodao da bi mi se odmah videla dodata knjiga
    }

    return {
        knjige,
        fetchKnjige,
        dodajKnjigu,
    }
}