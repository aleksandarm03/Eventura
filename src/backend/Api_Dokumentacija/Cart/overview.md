## Pregled Endpointova za Cart

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Cart**.

| Endpoint                        | Metoda | Opis                                              |
| ------------------------------- | ------ | ------------------------------------------------- |
| `/api/cart/{userId}`            | GET    | Vraća sadržaj korpe za korisnika                  |
| `/api/cart/{userId}/dodaj`      | POST   | Dodaje stavku u korpu                             |
| `/api/cart/{userId}/obrisi`     | DELETE | Briše stavku iz korpe                             |
| `/api/cart/{userId}/smanji`     | DELETE | Smanjuje količinu određene stavke u korpi          |

---

###  Detaljna dokumentacija

* [GET /api/cart/{{userId}}](./get.md)
* [POST /api/cart/{{userId}}/dodaj](./add.md)
* [DELETE /api/cart/{{userId}}/obrisi](./remove.md)
* [DELETE /api/cart/{{userId}}/smanji](./decrease.md)

---

###  Napomene

* Svi odgovori su u JSON formatu.
* `userId` je string koji identifikuje korisnika. 