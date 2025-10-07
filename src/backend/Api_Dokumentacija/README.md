#  Eventura API Dokumentacija

Dobrodošli u backend API dokumentaciju za aplikaciju **Eventura**. Ova dokumentacija pokriva sve dostupne endpointove po entitetima i pruža detaljne opise svakog zahteva i odgovora.

---

##  Entiteti i Dokumentacija

| Entitet     | Dokumentacija                                         |
| ---------   | ----------------------------------------------------- |
| **Event**   | [Pregled Event endpointova](./Event/overview.md)      |
| **User**    | [Pregled User endpointova](./User/overview.md)        |
| **Ticket**  | [Pregled Ticket endpointova](./Ticket/overview.md)    |
| **Resource**| [Pregled Resource endpointova](./Resource/overview.md)|
| **Contact** | [Pregled Contact endpointova](./Contact/overview.md)  |
| **Rating**  | [Pregled Rating endpointova](./Rating/overview.md)    |
| **Cart**    | [Pregled Cart endpointova](./Cart/overview.md)        |
| **Image**   | [Pregled Image endpointova](./Image/overview.md)      |
| **Upload**  | [Pregled Upload endpointova](./Upload/overview.md)      |

---

##  Opšti principi

* Svi odgovori su u **JSON** formatu
* Format datuma: `ISO 8601` (`2025-07-09T00:00:00Z`)
* `id` polja su tipa **MongoDB ObjectId** (24 karaktera)
* Korišćenje paginacije: `page`, `pageSize` (gde je primenjivo)



---

##  Kako koristiti dokumentaciju

Svaki entitet ima svoj folder, a u njemu:

* `.md` fajl po svakom endpointu (npr. `create.md`, `get.md`, `filter.md`)
* `overview.md` fajl sa sažetim prikazom svih ruta


---

> Verzija: `v1.0.0`
>
> Autor: Backend tim Eventura

