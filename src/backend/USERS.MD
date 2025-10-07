# USERS kolekcija (MongoDB)

Ova kolekcija sadrži sledeća polja za svakog korisnika:

- **Id**: Jedinstveni identifikator korisnika (ObjectId)
- **Ime**: Ime korisnika
- **Prezime**: Prezime korisnika
- **DatumRodjenja**: Datum rođenja korisnika (DateTime)
- **Email**: Email adresa korisnika
- **Lozinka**: Hesirana lozinka korisnika
- **Pol**: Pol korisnika
- **Telefon**: Broj telefona korisnika
- **Grad**: Grad korisnika
- **Drzava**: Država korisnika (default RS)
- **Role**: Uloga korisnika (KORISNIK, ORGANIZATOR, DOBAVLJAC, SUPER_ADMIN)
- **Balans**: Balans korisnika
- **KupljeneKarte**: Lista ID-jeva kupljenih karata
- **KreiraniEventovi**: Lista ID-jeva događaja koje je korisnik kreirao
- **PrijavljeniEventovi**: Lista ID-jeva događaja na koje je korisnik prijavljen
- **Organizacija**: Objekat sa podacima o organizaciji (PIB, Naziv, Adresa, Opis, Logo)
- **KreiraniResursi**: Lista resursa koje je korisnik kreirao (ako je dobavljač)
- **Korpa**: Lista stavki u korpi korisnika (lista objekata tipa CartItem)
- **RezervisaniResursi**: Lista rezervisanih resursa korisnika (lista objekata tipa RezervisanResurs)
- **Odobreno**: Da li je korisnik odobren (bool)
- **Slika**: Slika korisnika (link ili base64)

## Organizacija (objekat)
- **PIB**: PIB organizacije
- **Naziv**: Naziv organizacije
- **Adresa**: Adresa organizacije
- **Opis**: Opis organizacije
- **Logo**: Logo organizacije 

## Korpa (CartItem objekat)
- **EventId**: ID događaja za koji je karta u korpi
- **TipKarte**: Tip karte (npr. Regular, VIP)
- **Kolicina**: Količina karata tog tipa u korpi

## RezervisaniResursi (RezervisanResurs objekat)
- **EventId**: ID događaja za koji je resurs rezervisan
- **ResursId**: ID resursa koji je rezervisan
- **Kolicina**: Količina rezervisanog resursa (uvek 1)
- **Cena**: Cena rezervisanog resursa
- **DatumRezervacije**: Datum kada je resurs rezervisan 