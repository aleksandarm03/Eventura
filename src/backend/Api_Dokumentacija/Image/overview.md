# Pregled endpointova za slike (Image)

Ovaj dokument sadrži spisak svih dostupnih REST endpointova vezanih za rad sa slikama (dinamičko skaliranje, keširanje, preuzimanje skaliranih verzija).

| Endpoint                                 | Metoda | Opis                                    |
|------------------------------------------|--------|-----------------------------------------|
| `/api/image/scale-by-id`                 | GET    | Vraća skaliranu verziju slike po ID-ju entiteta |
| `/api/image/scale`                       | POST   | Vraća skaliranu verziju slike na osnovu Base64  |

---

### Detaljna dokumentacija

* [GET /api/image/scale-by-id](./scale_by_id.md)
* [POST /api/image/scale](./scale.md)

---

### Napomene

* Svi odgovori su u JSON formatu.
* Vraćene slike su u Base64 formatu, spremne za <img> tag ili API. 