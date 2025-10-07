# TICKETS kolekcija (MongoDB)

Ova kolekcija sadrži sledeća polja za svaku kartu:

- **Id**: Jedinstveni identifikator karte (ObjectId)
- **Tip**: Tip karte (REGULAR, VIP, ...)
- **QrKod**: QR kod karte (string)
- **EventId**: ID događaja na koji se karta odnosi (ObjectId)
- **OrganizatorId**: ID korisnika koji je organizator te karte (ObjectId)
- **Cena**: Cena karte (decimal)
- **PromoKodovi**: Lista promo kodova (stringovi) 