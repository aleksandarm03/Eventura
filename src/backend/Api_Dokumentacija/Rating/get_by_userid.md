## Get Rating by User ID – `/api/Rating/{userId}`

###  Endpoint

```
GET /api/Rating/{userId}
```

###  Opis

Vraća rating za određenog korisnika.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| userId    | string  | Da       | ID korisnika            |

###  Odgovor (200 OK)

```json
{
  "userId": "64d7f0...",
  "value": 4,
  "date": "2024-01-15T10:30:00Z"
}
```

###  Greške

* `404 Not Found` - ako korisnik nema rating

###  Napomena

* Vraća rating objekat ako korisnik ima ocenu
* Ako korisnik nema rating, vraća 404 grešku 