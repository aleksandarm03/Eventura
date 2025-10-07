## Create Resource – `/api/Resource`

###  Endpoint

```
POST /api/Resource
```

###  Opis

Kreira novi resurs u bazi na osnovu prosleđenih podataka.

###  Request body (ResourceDto)

```json
{
  "id": "",
  "naziv": "Katering usluge",
  "dobavljacId": "64d7f0...",
  "kolicina": 100,
  "cena": 25.50,
  "datumOd": "2024-07-01T00:00:00Z",
  "datumDo": "2024-07-31T00:00:00Z",
  "dostupno": true
}
```

###  Odgovor (201 Created)

```json
{
  "id": "64d7f0...",
  "naziv": "Katering usluge",
  "dobavljacId": "64d7f0...",
  "kolicina": 100,
  "cena": 25.50,
  "datumOd": "2024-07-01T00:00:00Z",
  "datumDo": "2024-07-31T00:00:00Z",
  "dostupno": true
}
```

###  Greške

* `400 Bad Request` ako su podaci neispravni

###  Napomena

* Backend će generisati `id` ako nije prosleđen
* `dobavljacId` mora biti validan MongoDB ObjectId 