## Pregled Endpointova za Contact

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za entitet **Contact**.

| Endpoint                | Metoda | Opis                                    |
| ----------------------- | ------ | --------------------------------------- |
| `/api/Contact/send`     | POST   | Šalje kontakt poruku preko email-a      |

---

###  Detaljna dokumentacija

* [POST /api/Contact/send](./send.md)

---

###  Napomene

* Ovaj endpoint služi za slanje kontakt poruka sa web sajta.
* Poruke se šalju preko Gmail servisa.
* Sva polja su obavezna osim Subject-a.
* Email adresa se validira pre slanja. 