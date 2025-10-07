## Filter Događaja – `/api/Event/filter`

###  Endpoint

```
POST /api/Event/filter
```

###  Opis

Vraća paginiranu listu događaja koji ispunjavaju zadate kriterijume filtriranja po:

* **Nazivu**
* **Lokaciji (gradu)**
* **Opsegu datuma (od–do)**
* (automatski filtrira prošle događaje ako `startDateFrom` nije unet)

---

###  Request body (JSON – `EventFilterRequestDTO`)

| Polje           | Tip         | Obavezno | Opis                                                             |
| --------------- | ----------- | -------- | ---------------------------------------------------------------- |
| `name`          | `string`    | Ne       | Filtrira događaje po nazivu (case-insensitive)                   |
| `location`      | `string`    | Ne       | Filtrira po gradu u okviru lokacije                              |
| `startDateFrom` | `DateTime?` | Ne       | Početni datum događaja. Ako nije unet, koristi se današnji datum |
| `startDateTo`   | `DateTime?` | Ne       | Krajnji datum događaja                                           |
| `page`          | `int`       | Ne       | Broj strane (default: `1`)                                       |
| `pageSize`      | `int`       | Ne       | Broj rezultata po strani (default: `10`)                         |

####  Primer:

```json
{
  "name": "koncert",
  "location": "Beograd",
  "startDateFrom": "2025-07-08",
  "startDateTo": "2025-08-01",
  "page": 1,
  "pageSize": 10
}
```

---

###  Odgovor (200 OK)

```json
{
  "totalCount": 42,
  "page": 1,
  "pageSize": 10,
  "events": [
    {
      "id": "64d7f0...",
      "naziv": "Letnji koncert",
      "organizatorId": "64d7...",
      "prihod": 5000,
      "lokacija": {
        "mapa": "https://maps.google.com/...",
        "grad": "Beograd"
      },
      "blog": "...",
      "smestajPonuda": "...",
      "dani": [
        {
          "datum": "2025-07-10T00:00:00Z",
          "naziv": "Dan 1",
          "idEventa": "..."
        }
      ],
      "karte": [],
      "resursi": []
    }
  ]
}
```

---

###  Napomena:

* Ako frontend **ne prosledi `startDateFrom`**, backend automatski koristi **današnji datum** kao početak — time se ignorišu prošli događaji.
* `startDateTo` uključuje **celi taj dan** (do 23:59:59).
* Filtriranje je **case-insensitive** (za `name` i `location`).
* Backend vraća i `totalCount` radi prikaza paginacije.

---


