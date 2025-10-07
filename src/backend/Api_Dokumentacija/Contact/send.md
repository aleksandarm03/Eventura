## Send Contact Message – `/api/Contact/send`

###  Endpoint

```
POST /api/Contact/send
```

###  Opis

Šalje kontakt poruku preko email-a koristeći Gmail servis.

###  Request body (ContactRequest)

```json
{
  "name": "Petar Petrović",
  "email": "petar@example.com",
  "subject": "Pitanje o događaju",
  "message": "Zdravo, imam pitanje o događaju..."
}
```

###  Parametri

| Parametar | Tip     | Obavezan | Opis                    |
| --------- | ------- | -------- | ----------------------- |
| name      | string  | Da       | Ime osobe koja šalje poruku |
| email     | string  | Da       | Email adresa (mora biti validna) |
| subject   | string  | Ne       | Tema poruke (default: "Poruka sa sajta") |
| message   | string  | Da       | Sadržaj poruke          |

###  Odgovor (200 OK)

```json
{
  "success": true,
  "message": "Poruka je uspešno poslata."
}
```

###  Greške

* `400 Bad Request` - ako su obavezna polja prazna ili email nije validan
* `500 Internal Server Error` - ako dođe do greške prilikom slanja email-a

###  Napomena

* Email adresa se validira pre slanja poruke
* Ako subject nije prosleđen, koristi se default vrednost "Poruka sa sajta"
* Poruka se šalje preko Gmail servisa konfigurisanog u aplikaciji 