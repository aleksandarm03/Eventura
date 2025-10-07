## Decrease Cart Item Quantity – `/api/cart/{userId}/smanji`

###  Endpoint

```
DELETE /api/cart/{userId}/smanji?eventId={eventId}&tipKarte={tipKarte}&kolicina={kolicina}
```

###  Opis

Smanjuje količinu određene stavke u korpi korisnika. Ako količina padne na 0, stavka se uklanja iz korpe.

###  Parametri

| Parametar | Tip    | Obavezan | Opis                    |
| --------- | ------ | -------- | ----------------------- |
| userId    | string | Da       | ID korisnika            |
| eventId   | string | Da       | ID događaja             |
| tipKarte  | string | Da       | Tip karte (npr. REGULAR, VIP) |
| kolicina  | int    | Ne       | Količina za smanjenje (default: 1) |

###  Odgovor (200 OK)

```
"Smanjeno."
```

###  Greške

* `400 Bad Request` - neuspešno smanjenje (npr. stavka ne postoji ili količina veća od postojeće)

###  Detalji implementacije

* Servis traži korisnika po `userId`. Ako korisnik ne postoji, vraća grešku.
* Pronalazi stavku u korpi po `eventId` i `tipKarte`.
* Ako stavka ne postoji ili je količina za smanjenje veća od postojeće, vraća grešku.
* Ako je količina za smanjenje jednaka trenutnoj količini, stavka se briše iz korpe.
* Inače, smanjuje količinu za zadatu vrednost.
* Ažurira korisnika u bazi.
* Vraća uspeh ili grešku u zavisnosti od validacija.

###  Napomena

* Ako količina nakon smanjenja bude 0, stavka se automatski uklanja iz korpe. 