# EVENTS kolekcija (MongoDB)

Ova kolekcija sadrži sledeća polja za svaki događaj:

- **Id**: Jedinstveni identifikator događaja (ObjectId)
- **Naziv**: Naziv događaja (string)
- **Opis**: Opis događaja (string)
- **Kategorija**: Kategorija događaja (string)
- **Slike**: Lista slika (stringovi)
- **DatumOd**: Datum početka događaja (DateTime)
- **DatumDo**: Datum završetka događaja (DateTime)
- **VremePocetka**: Vreme početka događaja (string)
- **Lokacije**: Lista lokacija (objekat sa Grad, Mapa, Markeri)
- **Kapacitet**: Maksimalan broj posetilaca (int)
- **TipoviUlaznica**: Lista tipova ulaznica (Tip, Cena, Kolicina)
- **DobavljaciKategorije**: Lista kategorija dobavljača (stringovi)
- **Dani**: Lista dana (objekat sa Datum, VremePocetka, VremeZavrsetka, Opis, Naziv, PrijavljeniDobavljaci)
- **KupljeneKarte**: Lista ID-jeva kupljenih karata
- **Resursi**: Lista ID-jeva resursa
- **PromoKodovi**: Lista objekata sa poljima: Naziv, Aktivnost (bool), DatumDo
- **Blog**: Blog vezan za događaj (string)
- **SmestajPonuda**: Ponuda smeštaja (string)
- **Objavljeno**: Da li je događaj objavljen (bool)

## Dani (objekat)
- **Datum**: Datum dana (DateTime)
- **VremePocetka**: Vreme početka (string)
- **VremeZavrsetka**: Vreme završetka (string)
- **Opis**: Opis dana (string)
- **Naziv**: Naziv dana (string)
- **PrijavljeniDobavljaci**: Lista ID-jeva dobavljača prijavljenih za taj dan

## PromoKodovi (objekat)
- **Naziv**: Naziv promo koda
- **Aktivnost**: Da li je promo kod aktivan (bool)
- **DatumDo**: Datum do kada važi promo kod (DateTime) 