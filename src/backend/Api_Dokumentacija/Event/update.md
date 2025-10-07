## Update Event – `/api/Event/{id}`

###  Endpoint

```
PUT /api/Event/{id}
```

###  Opis

Ažurira podatke o postojećem događaju na osnovu prosleđenog ID-a i tela zahteva.

###  Parametri

* `id` (string, 24 karaktera) — ID događaja koji se menja

###  Request body (EventDto)

Isti kao kod kreiranja, ali podaci zamenjuju postojeće:

```json
{
  "naziv": "Izmenjen naziv",
  "organizatorId": "64d7f0...",
  "prihod": 15000,
  "blog": "Ažurirani blog...",
  "smestajPonuda": "Novi hotel",
  "lokacija": {
    "grad": "Novi Sad",
    "mapa": "https://maps.google.com/..."
  },
  "dani": [
    {
      "datum": "2025-08-01T00:00:00Z",
      "naziv": "Dan 1",
      "idEventa": "..."
    }
  ],
  "karte": [],
  "resursi": []
}
```

###  Odgovor (204 No Content)

Bez tela odgovora.

###  Greške

* `404 Not Found` ako događaj sa datim ID ne postoji

###  Napomena

* ID se uzima iz URL-a, a ne iz tela zahteva
* Svi prethodni podaci se zamenjuju novim
