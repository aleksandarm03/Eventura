// Skripta za učitavanje dummy podataka u MongoDB
// Pokrenite sa: node load_dummy_data.js

const { MongoClient } = require('mongodb');

const uri = "mongodb://localhost:27017";
const client = new MongoClient(uri);

async function loadDummyData() {
    try {
        await client.connect();
        console.log("Povezan sa MongoDB");

        const database = client.db("EventuraDb");
        
        // Učitavanje događaja
        const eventsCollection = database.collection("Events");
        
        // Prvo obrišimo postojeće događaje
        await eventsCollection.deleteMany({});
        console.log("Obrisani postojeći događaji");

        const dummyEvents = [
            {
                _id: "e1dummyid1234567890",
                Naziv: "Test Event",
                Prihod: 50000,
                Lokacije: [
                    {
                        Grad: "Kragujevac",
                        Mapa: "https://openstreetmap.org/testevent",
                        Markeri: [
                            {
                                Lat: 44.0123,
                                Lon: 20.9111,
                                Naziv: "Glavna bina",
                                Boja: "#ff0000",
                                Velicina: 20
                            }
                        ]
                    }
                ],
                Blog: "Test blog poruka...",
                SmestajPonuda: "Test smeštaj",
                Dani: [
                    {
                        Datum: new Date("2025-09-01"),
                        Naziv: "Dan 1"
                    }
                ],
                Karte: [],
                Resursi: [],
                Kategorija: "Koncert",
                Opis: "Test opis događaja.",
                Slike: ["test1.jpg"],
                DatumOd: new Date("2025-09-01"),
                DatumDo: new Date("2025-09-01"),
                VremePocetka: "20:00",
                Kapacitet: 1000,
                TipoviUlaznica: [
                    { Tip: "REGULAR", Cena: 1000, Kolicina: 900 },
                    { Tip: "VIP", Cena: 2000, Kolicina: 100 }
                ],
                DobavljaciKategorije: ["Oprema", "Hrana"],
                Objavljeno: true
            },
            {
                _id: "e2dummyid1234567891",
                Naziv: "Rock Koncert",
                Prihod: 75000,
                Lokacije: [
                    {
                        Grad: "Beograd",
                        Mapa: "https://openstreetmap.org/rockconcert",
                        Markeri: [
                            {
                                Lat: 44.8150,
                                Lon: 20.4600,
                                Naziv: "Beograd Arena",
                                Boja: "#ff6600",
                                Velicina: 25
                            }
                        ]
                    }
                ],
                Blog: "Najbolji rock koncert godine!",
                SmestajPonuda: "Hotel Beograd",
                Dani: [
                    {
                        Datum: new Date("2025-10-15"),
                        Naziv: "Glavni koncert"
                    }
                ],
                Karte: [],
                Resursi: [],
                Kategorija: "Koncert",
                Opis: "Spektakularan rock koncert sa najboljim bendovima.",
                Slike: ["rock1.jpg", "rock2.jpg"],
                DatumOd: new Date("2025-10-15"),
                DatumDo: new Date("2025-10-15"),
                VremePocetka: "19:00",
                Kapacitet: 2000,
                TipoviUlaznica: [
                    { Tip: "STANDARD", Cena: 1500, Kolicina: 1800 },
                    { Tip: "VIP", Cena: 3000, Kolicina: 200 }
                ],
                DobavljaciKategorije: ["Oprema", "Hrana", "Svetlo"],
                Objavljeno: true
            },
            {
                _id: "e3dummyid1234567892",
                Naziv: "Tehnička Konferencija",
                Prihod: 25000,
                Lokacije: [
                    {
                        Grad: "Beograd",
                        Mapa: "https://openstreetmap.org/techconf",
                        Markeri: [
                            {
                                Lat: 44.7866,
                                Lon: 20.4489,
                                Naziv: "Sava Centar",
                                Boja: "#0066cc",
                                Velicina: 20
                            }
                        ]
                    }
                ],
                Blog: "Najnovije tehnologije i inovacije",
                SmestajPonuda: "Crowne Plaza",
                Dani: [
                    {
                        Datum: new Date("2025-11-20"),
                        Naziv: "Dan 1"
                    },
                    {
                        Datum: new Date("2025-11-21"),
                        Naziv: "Dan 2"
                    }
                ],
                Karte: [],
                Resursi: [],
                Kategorija: "Konferencija",
                Opis: "Međunarodna tehnička konferencija sa predavanjima o AI i ML.",
                Slike: ["tech1.jpg"],
                DatumOd: new Date("2025-11-20"),
                DatumDo: new Date("2025-11-21"),
                VremePocetka: "09:00",
                Kapacitet: 500,
                TipoviUlaznica: [
                    { Tip: "STUDENT", Cena: 500, Kolicina: 200 },
                    { Tip: "REGULAR", Cena: 1000, Kolicina: 250 },
                    { Tip: "PREMIUM", Cena: 2000, Kolicina: 50 }
                ],
                DobavljaciKategorije: ["Tehnologija", "Oprema"],
                Objavljeno: true
            }
        ];

        const result = await eventsCollection.insertMany(dummyEvents);
        console.log(`Učitano ${result.insertedCount} događaja`);

        // Učitavanje korisnika
        const usersCollection = database.collection("Users");
        await usersCollection.deleteMany({});
        
        const dummyUsers = [
            {
                _id: "68735f0035162f509d645b0c",
                Ime: "Test",
                Prezime: "Korisnik",
                Email: "test@example.com",
                Lozinka: "test123",
                Role: "KORISNIK",
                KreiraniEventovi: ["e1dummyid1234567890", "e2dummyid1234567891"],
                KupljeneKarte: [],
                Balans: 1000,
                Odobreno: true
            }
        ];

        const userResult = await usersCollection.insertMany(dummyUsers);
        console.log(`Učitano ${userResult.insertedCount} korisnika`);

        console.log("Dummy podaci uspešno učitani!");

    } catch (error) {
        console.error("Greška pri učitavanju podataka:", error);
    } finally {
        await client.close();
        console.log("Konekcija zatvorena");
    }
}

loadDummyData(); 