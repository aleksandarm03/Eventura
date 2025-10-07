# GET /api/image/scale-by-id

Vraća skaliranu verziju slike za korisnika, događaj ili resurs na osnovu ID-ja entiteta iz baze.

## Endpoint
```
GET /api/image/scale-by-id?entityType={user|event|resource}&entityId={id}&width={width}&height={height}&type={type}&index={index}
```

## Parametri
| Parametar   | Tip     | Obavezan | Opis                                                        |
|-------------|---------|----------|-------------------------------------------------------------|
| entityType  | string  | Da       | Tip entiteta: `user`, `event`, `resource`                   |
| entityId    | string  | Da       | ID entiteta iz baze (MongoDB ObjectId)                      |
| width       | int     | Da       | Željena širina slike                                        |
| height      | int     | Da       | Željena visina slike                                        |
| type        | string  | Ne       | Tip slike: `thumbnail`, `preview`, `full`, `custom`         |
| index       | int     | Ne       | (Samo za event) Indeks slike iz liste (default 0)           |

## Odgovor (200 OK)
```json
{
  "base64": "base64string_skalirane_slike..."
}
```

## Opis
- Pronađe originalnu sliku u bazi na osnovu tipa i ID-ja entiteta.
- Generiše ili vraća keširanu verziju slike u traženim dimenzijama.
- Vraća Base64 string slike spreman za <img> tag ili API.

## Primer
```
GET /api/image/scale-by-id?entityType=user&entityId=64d7f0...&width=100&height=100&type=thumbnail
``` 