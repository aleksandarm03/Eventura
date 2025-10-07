## Create Event – `/api/Event`

###  Endpoint

```
POST /api/Event
```

###  Opis

Kreira novi događaj u bazi na osnovu prosleđenih podataka.

###  Request body (EventDto)

```json
{
  "id": "",
  "naziv": "Letnji festival",
  "organizatorId": "64d7f0...",
  "blog": "Opis...",
  "smestajPonuda": "Hotel X",
  "lokacija": {
    "grad": "Beograd",
    "mapa": "https://maps.google.com/..."
  },
  "dani": [
    {
      "datum": "2025-07-10T00:00:00Z",
      "naziv": "Dan 1",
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

###  Odgovor (201 Created)

```json
{
  "id": "64d7f0...",
  "naziv": "Letnji festival",
  ...
}
```

###  Greške

* `400 Bad Request` ako su podaci neispravni

###  Napomena

* Backend će generisati `id` ako nije prosleđen
* Polja `karte` i `resursi` mogu biti prazne liste
