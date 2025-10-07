## Patch User – `/api/User/{id}`

###  Endpoint

```
PATCH /api/User/{id}
```

###  Opis

Delimično ažurira korisnika po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Request body

```json
{
  "ime": "Novo ime",
  "balans": 2500.00,
  "odobreno": true
}
```

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako korisnik sa datim ID-om ne postoji

###  Napomena

* Omogućava ažuriranje samo određenih polja
* Možete proslediti bilo koje polje iz UserDto objekta
* Ako korisnik ne postoji, vraća 404 grešku 