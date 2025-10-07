# CustomIcon API

## Pregled

CustomIcon API omogućava korisnicima da upload-uju i koriste custom ikone za markere na mapama. Korisnici mogu da kreiraju svoje ikone, kategorizuju ih i dele sa drugim korisnicima.

## Endpoints

### GET /api/CustomIcon
Vraća sve javno dostupne custom ikone.

### GET /api/CustomIcon/{id}
Vraća specifičnu custom ikonu po ID-u.

### GET /api/CustomIcon/category/{kategorija}
Vraća sve custom ikone iz određene kategorije.

### GET /api/CustomIcon/my-icons
Vraća custom ikone koje je kreirao trenutni korisnik (zahteva autentifikaciju).

### GET /api/CustomIcon/categories
Vraća listu svih dostupnih kategorija.

### POST /api/CustomIcon
Kreira novu custom ikonu (zahteva autentifikaciju).

### PUT /api/CustomIcon/{id}
Ažurira postojeću custom ikonu (zahteva autentifikaciju).

### DELETE /api/CustomIcon/{id}
Briše custom ikonu (zahteva autentifikaciju).

### POST /api/CustomIcon/{id}/increment-usage
Povećava brojač korišćenja za custom ikonu.

## Model

```json
{
  "id": "string",
  "naziv": "string",
  "opis": "string",
  "kategorija": "string",
  "slika": "string (base64)",
  "vlasnikId": "string",
  "javno": "boolean",
  "datumKreiranja": "datetime",
  "brojKoriscenja": "number"
}
```

## Kategorije

- **food**: Ikone vezane za hranu i piće
- **entertainment**: Ikone vezane za zabavu
- **transport**: Ikone vezane za transport
- **custom**: Korisničke ikone

## Napomene

- Maksimalna veličina slike je 2MB
- Podržani formati: PNG, JPG, JPEG, GIF
- Slike se čuvaju kao base64 stringovi
- Javne ikone su dostupne svim korisnicima
- Privatne ikone su dostupne samo vlasniku 