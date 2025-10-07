## Remove from Cart – `/api/cart/{userId}/obrisi`

###  Endpoint

```
DELETE /api/cart/{userId}/obrisi?eventId={eventId}&tipKarte={tipKarte}
```

###  Opis

Briše određenu stavku iz korpe korisnika.

###  Parametri

| Parametar | Tip    | Obavezan | Opis                    |
| --------- | ------ | -------- | ----------------------- |
| userId    | string | Da       | ID korisnika            |
| eventId   | string | Da       | ID događaja             |
| tipKarte  | string | Da       | Tip karte (npr. REGULAR, VIP) |

###  Odgovor (200 OK)

```
"Uklonjeno."
```

###  Greške

* `404 Not Found` - korisnik nije pronađen

###  Napomena

* Ako stavka ne postoji u korpi, vraća se 404 greška. 

###  Detalji implementacije

* Servis traži korisnika po `userId`. Ako korisnik ne postoji, vraća grešku.
* Iz korisnikove korpe uklanja sve stavke koje odgovaraju prosleđenom `eventId` i `tipKarte`.
* Ažurira korisnika u bazi.
* Vraća `true` ili `false` u zavisnosti od toga da li je korisnik pronađen. 