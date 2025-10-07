## Get All Tickets – `/api/Ticket`

###  Endpoint

```
GET /api/Ticket
```

###  Opis

Vraća listu svih karata iz baze.

###  Parametri

Nema parametara.

###  Odgovor (200 OK)

Lista objekata tipa `TicketDto`:

```json
[
  {
    "id": "64d7f0...",
    "tip": "REGULAR",
    "qrKod": "QR123456789",
    "eventId": "64d7f0...",
    "vlasnikId": "64d7f0...",
    "cena": 1500.00,
    "lokacija": "Beograd",
    "promoKodovi": {
      "id": "64d7f0...",
      "naziv": "SUMMER2024",
      "datumOd": "2024-06-01T00:00:00Z",
      "datumDo": "2024-08-31T00:00:00Z",
      "kolicina": 100,
      "iskoristeniUseri": []
    },
    "datumKupovine": "2024-01-15T10:30:00Z"
  }
]
```

###  Napomena

* Ovaj endpoint vraća **sve karte** iz kolekcije bez paginacije ili filtriranja.
* Idealno za prikaz svih karata u admin panelu. 