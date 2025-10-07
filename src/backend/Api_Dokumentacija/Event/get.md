## Get All Events – `/api/Event`

###  Endpoint

```
GET /api/Event
```

###  Opis

Vraća listu svih događaja iz baze.

###  Parametri

Nema parametara.

###  Odgovor (200 OK)

Lista objekata tipa `EventDto`:

```json
[
  {
    "id": "64d7f0...",
    "naziv": "Letnji festival",
    "organizatorId": "64d7...",
    "lokacija": {
      "mapa": "https://maps.google.com/...",
      "grad": "Novi Sad"
    },
    "blog": "Opis festivala...",
    "smestajPonuda": "Hotel X, Hostel Y",
    "dani": [
      {
        "datum": "2025-07-15T00:00:00Z",
        "naziv": "Prvi dan",
        "vremeZavrsetka": "23:00",
        "prijavljeniDobavljaci": []
      }
    ],
    "kupljeneKarte": [],
    "promoKodovi": [
      { "naziv": "PROMO10", "aktivnost": true, "datumDo": "2025-09-10" }
    ],
    "resursi": []
  }
]
```