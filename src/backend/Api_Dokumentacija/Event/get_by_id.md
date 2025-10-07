## Get Event By ID – `/api/Event/{id}`

###  Endpoint

```
GET /api/Event/{id}
```

###  Opis

Vraća jedan događaj po zadatom ID-u.

###  Parametri

* `id` (string, 24 karaktera) — ID događaja u MongoDB formatu

###  Odgovor (200 OK)

```json
{
  "id": "64d7f0...",
  "naziv": "Letnji festival",
  "organizatorId": "64d7...",
  "lokacija": {
    "mapa": "https://maps.google.com/...",
    "grad": "Novi Sad"
  },
  "blog": "Opis festivala...",
  "smestajPonuda": "Hotel X, Hostel Y",
  "dani": [
    {
      "datum": "2025-07-15T00:00:00Z",
      "naziv": "Prvi dan",
      "vremeZavrsetka": "23:00",
      "prijavljeniDobavljaci": []
    }
  ],
  "kupljeneKarte": [],
  "promoKodovi": [
    { "naziv": "PROMO10", "aktivnost": true, "datumDo": "2025-09-10" }
  ],
  "resursi": []
}
```

###  Greške

* `404 Not Found` ako događaj sa zadatim ID ne postoji

###  Napomena

* ID mora biti validan MongoDB ObjectId (24 karaktera)
* Idealno za detaljan prikaz pojedinačnog događaja
