## Get User by ID – `/api/User/{id}`

###  Endpoint

```
GET /api/User/{id}
```

###  Opis

Vraća jednog korisnika po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Odgovor (200 OK)

```json
{
  "id": "64d7f0...",
  "ime": "Petar",
  "prezime": "Petrović",
  "datumRodjenja": "1990-05-15T00:00:00Z",
  "email": "petar@example.com",
  "pol": "Muški",
  "telefon": "+381601234567",
  "grad": "Beograd",
  "drzava": "RS",
  "role": "KORISNIK",
  "balans": 1500.00,
  "kupljeneKarte": ["64d7f0..."],
  "events": ["64d7f0..."],
  "kreiraniEventovi": [],
  "organizacija": {
    "pib": "123456789",
    "brojEventova": 5,
    "ukupniPrihodi": 50000.00,
    "ukupanBrojPosetilaca": 1000,
    "budzet": 100000.00,
    "naziv": "EventPro",
    "adresa": "Beograd, Srbija",
    "opis": "Organizacija događaja",
    "logo": "logo.png"
  },
  "odobreno": true,
  "slika": "profile.jpg"
}
```

###  Greške

* `404 Not Found` - ako korisnik sa datim ID-om ne postoji

###  Napomena

* ID mora biti validan MongoDB ObjectId (24 karaktera) 