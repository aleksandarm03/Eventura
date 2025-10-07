## Get All Users – `/api/User`

###  Endpoint

```
GET /api/User
```

###  Opis

Vraća listu svih korisnika iz baze.

###  Parametri

Nema parametara.

###  Odgovor (200 OK)

Lista objekata tipa `UserDto`:

```json
[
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
]
```

###  Napomena

* Ovaj endpoint vraća **sve korisnike** iz kolekcije bez paginacije ili filtriranja.
* Idealno za prikaz svih korisnika u admin panelu. 