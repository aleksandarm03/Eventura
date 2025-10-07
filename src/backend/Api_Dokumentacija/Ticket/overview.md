## Pregled Endpointova za Ticket

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Ticket**.

| Endpoint                | Metoda | Opis                                    |
| ----------------------- | ------ | --------------------------------------- |
| `/api/Ticket`           | GET    | Vraća sve karte                         |
| `/api/Ticket/{id}`      | GET    | Vraća jednu kartu po ID-u               |
| `/api/Ticket`           | POST   | Kreira novu kartu                       |
| `/api/Ticket/{id}`      | PUT    | Ažurira postojeću kartu po ID-u         |
| `/api/Ticket/{id}`      | DELETE | Briše kartu po ID-u                     |

---

###  Detaljna dokumentacija

* [GET /api/Ticket](./get.md)
* [GET /api/Ticket/{id}](./get_by_id.md)
* [POST /api/Ticket](./create.md)
* [PUT /api/Ticket/{id}](./update.md)
* [DELETE /api/Ticket/{id}](./delete.md)

---

###  Napomene

* Svi `id` parametri su MongoDB ObjectId (24 karaktera).
* Svi odgovori su u JSON formatu. 