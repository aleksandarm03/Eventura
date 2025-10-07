## Create Ticket – `/api/Ticket`

###  Endpoint

```
POST /api/Ticket
```

###  Opis

Kreira novu kartu u bazi na osnovu prosleđenih podataka.

###  Request body (TicketDto)

```json
{
  "id": "",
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

###  Odgovor (201 Created)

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

* `400 Bad Request` ako su podaci neispravni

###  Napomena

* Backend će generisati `id` ako nije prosleđen
* `eventId` i `vlasnikId` moraju biti validni MongoDB ObjectId
* Tip karte može biti "REGULAR" ili "VIP" 