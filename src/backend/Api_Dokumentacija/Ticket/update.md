## Update Ticket – `/api/Ticket/{id}`

###  Endpoint

```
PUT /api/Ticket/{id}
```

###  Opis

Ažurira postojeću kartu po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Request body (TicketDto)

```json
{
  "id": "64d7f0...",
  "tip": "VIP",
  "qrKod": "QR123456789",
  "eventId": "64d7f0...",
  "vlasnikId": "64d7f0...",
  "cena": 2500.00,
  "lokacija": "Beograd",
  "promoKodovi": {
    "id": "64d7f0...",
    "naziv": "VIP2024",
    "datumOd": "2024-06-01T00:00:00Z",
    "datumDo": "2024-08-31T00:00:00Z",
    "kolicina": 50,
    "iskoristeniUseri": []
  },
  "datumKupovine": "2024-01-15T10:30:00Z"
}
```

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako karta sa datim ID-om ne postoji

###  Napomena

* ID u URL-u mora se poklapati sa ID-om u request body-ju
* Ako karta ne postoji, vraća 404 grešku 