# Uputstvo za automatski import dummy podataka u MongoDB

Ovaj folder sadrži skriptu i JSON fajlove za automatsko punjenje baze test podacima za aplikaciju **Eventura**.

## Sadržaj
- `dummy_users.json` — korisnici
- `dummy_events.json` — događaji
- `dummy_tickets.json` — karte
- `dummy_resources.json` — resursi
- `import_dummy_data.js` — Node.js skripta za automatski import

## Kako koristiti

1. **Instaliraj Node.js** (ako već nije instaliran):
   - [Preuzmi Node.js](https://nodejs.org/)

2. **Instaliraj potrebne pakete** (samo prvi put):
   ```bash
   npm install mongodb
   ```
   (Pokreni ovu komandu u ovom folderu ili u root-u projekta)

3. **Pokreni skriptu za import:**
   ```bash
   node import_dummy_data.js
   ```

4. Skripta će:
   - Očistiti postojeće podatke iz kolekcija: `Users`, `Events`, `Tickets`, `Resources`
   - Ubaciti podatke iz odgovarajućih JSON fajlova

## Napomene
- Skripta koristi lokalnu MongoDB instancu (`mongodb://localhost:27017`) i bazu `EventuraDb`.
- Lozinke u dummy korisnicima su dummy hash vrednosti (nisu prave lozinke).
- Ako želiš da menjaš podatke, izmeni odgovarajući JSON fajl i ponovo pokreni skriptu.
- Ako neki fajl ne postoji, biće preskočen.

---

**Autor:** Eventura tim
