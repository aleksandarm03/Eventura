# POST /api/image/scale

Vraća skaliranu verziju bilo koje slike na osnovu Base64 stringa i traženih dimenzija.

## Endpoint
```
POST /api/image/scale
```

## Request body (JSON)
```json
{
  "base64": "base64string_originalne_slike",
  "width": 200,
  "height": 200,
  "type": "thumbnail"
}
```
- `base64` (string, obavezno): Originalna slika u Base64 formatu
- `width` (int, obavezno): Željena širina slike
- `height` (int, obavezno): Željena visina slike
- `type` (string, opciono): Tip slike (`thumbnail`, `preview`, `full`, `custom`)

## Odgovor (200 OK)
```json
{
  "base64": "base64string_skalirane_slike..."
}
```

## Opis
- Primi Base64 string slike i dimenzije.
- Generiše ili vraća keširanu verziju slike u traženim dimenzijama.
- Vraća Base64 string slike spreman za <img> tag ili API.

## Primer
```
POST /api/image/scale
{
  "base64": "...",
  "width": 100,
  "height": 100,
  "type": "thumbnail"
}
``` 