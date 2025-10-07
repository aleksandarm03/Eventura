## Prijavi Dobavljača na Događaj – `/api/User/{userId}/prijavi-na-dogadjaj/{eventId}`

###  Endpoint

```
POST /api/User/{userId}/prijavi-na-dogadjaj/{eventId}
```

###  Opis

Prijavljuje dobavljača na određeni događaj.

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| userId    | string  | Da       | ID korisnika (dobavljača) |
| eventId   | string  | Da       | ID događaja             |

###  Odgovor (200 OK)

```json
{
  "message": "Uspešno ste se prijavili na događaj."
}
```

###  Greške

* `400 Bad Request` - ako je dobavljač već prijavljen ili nije validan

###  Napomena

* Korisnik mora biti dobavljač (DOBAVLJAC role)
* Dobavljač se može prijaviti samo jednom na isti događaj
* Ako je dobavljač već prijavljen, vraća 400 grešku 