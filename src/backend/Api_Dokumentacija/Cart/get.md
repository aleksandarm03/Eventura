## Get Cart – `/api/cart/{userId}`

###  Endpoint

```
GET /api/cart/{userId}
```

###  Opis

Vraća sadržaj korpe za datog korisnika.

###  Parametri

| Parametar | Tip    | Obavezan | Opis                    |
| --------- | ------ | -------- | ----------------------- |
| userId    | string | Da       | ID korisnika            |

###  Odgovor (200 OK)

Lista objekata tipa `CartItemDto`:

```json
[
  {
    "eventId": "64d7f0...",
    "tipKarte": "REGULAR",
    "kolicina": 2
  }
]
```

###  Greške

* `404 Not Found` - ako korisnik nema korpu

###  Napomena

* Ako korisnik nema nijednu stavku u korpi, vraća se prazna lista. 

###  Detalji implementacije

* Servis traži korisnika po prosleđenom `userId`.
* Ako korisnik postoji, vraća se lista svih stavki iz njegove korpe (`korpa`).
* Ako korisnik ne postoji ili nema korpu, vraća se prazna lista ili 404.
* Svaka stavka sadrži: `eventId`, `tipKarte`, `kolicina`. 