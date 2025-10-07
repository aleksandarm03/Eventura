## Pregled Endpointova za Resource

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Resource**.

| Endpoint                | Metoda | Opis                                    |
| ----------------------- | ------ | --------------------------------------- |
| `/api/Resource`         | GET    | Vraća sve resurse                       |
| `/api/Resource/{id}`    | GET    | Vraća jedan resurs po ID-u              |
| `/api/Resource`         | POST   | Kreira novi resurs                      |
| `/api/Resource/{id}`    | PUT    | Ažurira postojeći resurs po ID-u        |
| `/api/Resource/{id}`    | DELETE | Briše resurs po ID-u                    |

---

###  Detaljna dokumentacija

* [GET /api/Resource](./get.md)
* [GET /api/Resource/{id}](./get_by_id.md)
* [POST /api/Resource](./create.md)
* [PUT /api/Resource/{id}](./update.md)
* [DELETE /api/Resource/{id}](./delete.md)

---

###  Napomene

* Svi `id` parametri su MongoDB ObjectId (24 karaktera).
* Resursi predstavljaju ponude dobavljača za događaje.
* Svi odgovori su u JSON formatu. 