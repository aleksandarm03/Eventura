## Get Ticket by ID – `/api/Ticket/{id}`

###  Endpoint

```
GET /api/Ticket/{id}
```

###  Opis

Vraća jednu kartu po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Odgovor (200 OK)

```json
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
```

###  Greške

* `404 Not Found` - ako karta sa datim ID-om ne postoji

###  Napomena

* ID mora biti validan MongoDB ObjectId (24 karaktera) 