## Delete Rating – `/api/Rating/{userId}`

###  Endpoint

```
DELETE /api/Rating/{userId}
```

###  Opis

Briše rating za određenog korisnika.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| userId    | string  | Da       | ID korisnika            |

###  Odgovor (204 No Content)

Nema sadržaja u odgovoru.

###  Napomena

* Uvek vraća 204 No Content, bez obzira da li je rating postojao ili ne
* Operacija je idempotentna 