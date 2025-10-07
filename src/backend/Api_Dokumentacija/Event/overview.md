## Pregled Endpointova za Event

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Event**.

| Endpoint            | Metoda | Opis                                    |
| ------------------- | ------ | --------------------------------------- |
| `/api/Event`        | GET    | Vraća sve događaje                      |
| `/api/Event/{id}`   | GET    | Vraća jedan događaj po ID-u             |
| `/api/Event`        | POST   | Kreira novi događaj                     |
| `/api/Event/{id}`   | PUT    | Ažurira postojeći događaj po ID-u       |
| `/api/Event/{id}`   | DELETE | Briše događaj po ID-u                   |
| `/api/Event/filter` | POST   | Vraća događaje koji ispunjavaju filtere |

---

###  Detaljna dokumentacija

* [GET /api/Event](./get.md)
* [GET /api/Event/{id}](./getbyid.md)
* [POST /api/Event](./create.md)
* [PUT /api/Event/{id}](./update.md)
* [DELETE /api/Event/{id}](./delete.md)
* [POST /api/Event/filter](./filter.md)

---

###  Napomene

* Svi `id` parametri su MongoDB ObjectId (24 karaktera).
* Koristite filter endpoint za paginaciju i pretragu prema kriterijumima.
* Svi odgovori su u JSON formatu.
