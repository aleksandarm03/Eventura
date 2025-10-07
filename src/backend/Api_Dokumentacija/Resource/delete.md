## Delete Resource – `/api/Resource/{id}`

###  Endpoint

```
DELETE /api/Resource/{id}
```

###  Opis

Briše resurs po ID-u.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| id        | string  | Da       | MongoDB ObjectId (24 karaktera) |

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Greške

* `404 Not Found` - ako resurs sa datim ID-om ne postoji

###  Napomena

* Ako resurs ne postoji, vraća 404 grešku
* Operacija je trajna i ne može se poništiti 