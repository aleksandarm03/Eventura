## Delete Event – `/api/Event/{id}`

###  Endpoint

```
DELETE /api/Event/{id}
```

###  Opis

Briše događaj iz baze na osnovu ID-a.

###  Parametri

* `id` (string, 24 karaktera) — ID događaja koji se briše

###  Odgovor (204 No Content)

Bez tela odgovora.

###  Greške

* `404 Not Found` ako događaj ne postoji

###  Napomena

* Brisanje je trajno i ne postoji opcija za povraćaj podatka
* Koristiti oprezno
