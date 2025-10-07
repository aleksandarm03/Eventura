## Get Average Rating – `/api/Rating/average`

###  Endpoint

```
GET /api/Rating/average
```

###  Opis

Vraća prosečan rating svih korisnika.

###  Parametri

Nema parametara.

###  Odgovor (200 OK)

```json
4.2
```

###  Napomena

* Vraća decimalnu vrednost koja predstavlja prosečan rating
* Ako nema ratinga, vraća 0 