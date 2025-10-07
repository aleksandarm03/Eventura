## Pregled Endpointova za User

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **User**.

| Endpoint                                    | Metoda | Opis                                    |
| ------------------------------------------- | ------ | --------------------------------------- |
| `/api/User`                                 | GET    | Vraća sve korisnike                     |
| `/api/User/{id}`                            | GET    | Vraća jednog korisnika po ID-u          |
| `/api/User/{id}`                            | PUT    | Ažurira postojećeg korisnika po ID-u    |
| `/api/User/{id}`                            | PATCH  | Delimično ažurira korisnika po ID-u     |
| `/api/User/{id}`                            | DELETE | Briše korisnika po ID-u                 |
| `/api/User/{userId}/prijavi-na-dogadjaj/{eventId}` | POST | Prijavljuje dobavljača na događaj       |

---

###  Detaljna dokumentacija

* [GET /api/User](./get.md)
* [GET /api/User/{id}](./get_by_id.md)
* [PUT /api/User/{id}](./update.md)
* [PATCH /api/User/{id}](./patch.md)
* [DELETE /api/User/{id}](./delete.md)
* [POST /api/User/{userId}/prijavi-na-dogadjaj/{eventId}](./prijavi_na_dogadjaj.md)

---

###  Napomene

* Svi `id` parametri su MongoDB ObjectId (24 karaktera).
* Kreiranje korisnika se vrši preko Auth/Register endpointa.
* Svi odgovori su u JSON formatu. 