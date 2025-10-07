## Update User – `/api/User/{id}`

###  Endpoint

```
PUT /api/User/{id}
```

###  Opis

Ažurira postojećeg korisnika po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Request body (UserDto)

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
  "role": "ORGANIZATOR",
  "balans": 2000.00,
  "kupljeneKarte": ["64d7f0..."],
  "events": ["64d7f0..."],
  "kreiraniEventovi": ["64d7f0..."],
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

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako korisnik sa datim ID-om ne postoji

###  Napomena

* ID u URL-u mora se poklapati sa ID-om u request body-ju
* Ako korisnik ne postoji, vraća 404 grešku 