## Get All Resources – `/api/Resource`

###  Endpoint

```
GET /api/Resource
```

###  Opis

Vraća listu svih resursa iz baze.

###  Parametri

Nema parametara.

###  Odgovor (200 OK)

Lista objekata tipa `ResourceDto`:

```json
[
  {
    "id": "64d7f0...",
    "naziv": "Katering usluge",
    "dobavljacId": "64d7...",
    "kolicina": 100,
    "cena": 25.50,
    "datumOd": "2024-07-01T00:00:00Z",
    "datumDo": "2024-07-31T00:00:00Z",
    "dostupno": true
  }
]
```

###  Napomena

* Ovaj endpoint vraća **sve resurse** iz kolekcije bez paginacije ili filtriranja.
* Idealno za prikaz svih dostupnih resursa u admin panelu. 