## Update Resource – `/api/Resource/{id}`

###  Endpoint

```
PUT /api/Resource/{id}
```

###  Opis

Ažurira postojeći resurs po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Request body (ResourceDto)

```json
{
  "id": "64d7f0...",
  "naziv": "Ažurirani katering",
  "dobavljacId": "64d7f0...",
  "kolicina": 150,
  "cena": 30.00,
  "datumOd": "2024-07-01T00:00:00Z",
  "datumDo": "2024-07-31T00:00:00Z",
  "dostupno": true
}
```

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako resurs sa datim ID-om ne postoji
* `500 Internal Server Error` - ako dođe do greške prilikom ažuriranja

###  Napomena

* ID u URL-u mora se poklapati sa ID-om u request body-ju
* Ako resurs ne postoji, vraća 404 grešku 