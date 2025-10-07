# POST /api/upload/images

Omogućava upload jedne ili više slika, automatsku kompresiju, smanjenje kvaliteta i konverziju u Base64 format.

## Endpoint
```
POST /api/upload/images
```

## Request (multipart/form-data)
- Polje: `Files` (jedan ili više fajlova tipa slika)

## Odgovor (200 OK)
```json
{
  "base64Images": [
    "base64string1...",
    "base64string2..."
  ]
}
```

## Opis
- Primi slike kao fajlove (npr. iz forme ili frontend aplikacije).
- Svaka slika se automatski:
  - Smanji na maksimalnu širinu 800px (ako je potrebno)
  - Kompresuje na kvalitet 60
  - Konvertuje u Base64 string
- Vraća listu Base64 stringova spremnih za čuvanje u bazi ili dalje procesiranje.

