## Add to Cart – `/api/cart/{userId}/dodaj`

###  Endpoint

```
POST /api/cart/{userId}/dodaj
```

###  Opis

Dodaje novu stavku u korpu korisnika ili povećava količinu postojeće stavke.

###  Parametri

| Parametar | Tip    | Obavezan | Opis                    |
| --------- | ------ | -------- | ----------------------- |
| userId    | string | Da       | ID korisnika            |

###  Request body (CartItemDto)

```json
{
  "eventId": "64d7f0...",
  "tipKarte": "REGULAR",
  "kolicina": 1
}
```

###  Odgovor (200 OK)

```
"Dodato u korpu."
```

###  Greške

* `400 Bad Request` - neuspešno dodavanje (npr. nepostojeći korisnik, događaj ili nema dovoljno karata)

###  Napomena

* Ako stavka već postoji u korpi, količina se povećava za prosleđenu vrednost. 

###  Detalji implementacije

* Servis traži korisnika po `userId`. Ako korisnik ne postoji, vraća grešku.
* Proverava da li događaj (`eventId`) postoji i da li tip karte (`tipKarte`) postoji za taj događaj.
* Proverava da li ima dovoljno karata za traženi tip i količinu.
* Ako stavka već postoji u korpi, povećava količinu (ali ne može preći maksimalnu dostupnu količinu).
* Ako stavka ne postoji, dodaje novu stavku u korpu.
* Na kraju ažurira korisnika u bazi.
* Vraća `true` ili `false` u zavisnosti od validacija. 