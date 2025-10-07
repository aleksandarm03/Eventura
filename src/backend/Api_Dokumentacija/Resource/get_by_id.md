## Get Resource by ID – `/api/Resource/{id}`

###  Endpoint

```
GET /api/Resource/{id}
```

###  Opis

Vraća jedan resurs po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Odgovor (200 OK)

```json
{
  "id": "64d7f0...",
  "naziv": "Katering usluge",
  "dobavljacId": "64d7...",
  "kolicina": 100,
  "cena": 25.50,
  "datumOd": "2024-07-01T00:00:00Z",
  "datumDo": "2024-07-31T00:00:00Z",
  "dostupno": true
}
```

###  Greške

* `404 Not Found` - ako resurs sa datim ID-om ne postoji

###  Napomena

* ID mora biti validan MongoDB ObjectId (24 karaktera) 