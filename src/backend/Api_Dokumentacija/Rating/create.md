## Create/Update Rating – `/api/Rating`

###  Endpoint

```
POST /api/Rating
```

###  Opis

Dodaje novi rating ili ažurira postojeći rating za korisnika.

###  Request body (RatingDto)

```json
{
  "userId": "64d7f0...",
  "value": 4,
  "date": "2024-01-15T10:30:00Z"
}
```

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| userId    | string  | Da       | ID korisnika            |
| value     | int     | Da       | Rating vrednost (1-5)   |
| date      | DateTime| Ne       | Datum ratinga (default: trenutno vreme) |

###  Odgovor (200 OK)

```json
{
  "userId": "64d7f0...",
  "value": 4,
  "date": "2024-01-15T10:30:00Z"
}
```

###  Greške

* `400 Bad Request` - ako rating vrednost nije između 1 i 5

###  Napomena

* Ako korisnik već ima rating, ovaj endpoint će ga ažurirati
* Datum se automatski postavlja na trenutno vreme ako nije prosleđen 