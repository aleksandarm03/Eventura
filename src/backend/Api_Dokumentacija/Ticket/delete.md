## Delete Ticket – `/api/Ticket/{id}`

###  Endpoint

```
DELETE /api/Ticket/{id}
```

###  Opis

Briše kartu po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako karta sa datim ID-om ne postoji

###  Napomena

* Ako karta ne postoji, vraća 404 grešku
* Operacija je trajna i ne može se poništiti 