## Pregled Endpointova za Rating

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Rating**.

| Endpoint                | Metoda | Opis                                    |
| ----------------------- | ------ | --------------------------------------- |
| `/api/Rating`           | POST   | Dodaje ili ažurira rating za korisnika  |
| `/api/Rating/{userId}`  | GET    | Vraća rating za određenog korisnika     |
| `/api/Rating/average`   | GET    | Vraća prosečan rating svih korisnika    |
| `/api/Rating/count`     | GET    | Vraća ukupan broj ratinga               |
| `/api/Rating/{userId}`  | DELETE | Briše rating za određenog korisnika     |

---

###  Detaljna dokumentacija

* [POST /api/Rating](./create.md)
* [GET /api/Rating/{userId}](./get_by_userid.md)
* [GET /api/Rating/average](./get_average.md)
* [GET /api/Rating/count](./get_count.md)
* [DELETE /api/Rating/{userId}](./delete.md)

---

###  Napomene

* Rating vrednost mora biti između 1 i 5.
* Ako korisnik već ima rating, POST metoda će ga ažurirati.
* Svi odgovori su u JSON formatu. 