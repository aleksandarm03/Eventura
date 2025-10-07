# Instalacija i podešavanje MongoDB baze podataka

## Uvod

**MongoDB** je popularna open-source **NoSQL** baza podataka zasnovana na modelu **dokumenata**. Umesto tradicionalnog relacionog pristupa sa tabelama i redovima, MongoDB koristi **kolekcije** i **dokumente** u formatu **BSON** (slično JSON-u).

---

## Instalacija MongoDB-a

### Windows

1. Preuzeti instalacioni fajl sa zvanične stranice:

🔗 [MongoDB Community Server - Windows](https://www.mongodb.com/try/download/community)

2. Izabrati:
   - **Version**: Preporučena najnovija verzija
   - **OS**: Windows
   - **Package**: MSI

3. Pokrenuti instalaciju i pratiti korake:
   - Klik **Next**
   - Štiklirati **I accept the terms in the Licence Agreement** → **Next**
   - Klik **Complete**
   - Štiklirati **Install MongoDB as a service** i radio button **Run service as Network Service user**, pritom ne dirati ostale text box-ove jer su to default-ne vrednosti za ime servica kao i putanja do podataka i logova -> **Next**
   - Štiklirati **Install MongoDB Compass** -> **Next**
   - **Install**


4. **Pokretanje MongoDB servera:**
   - Servis će biti automatski pokrenut nakon instalacije.
   - Proveriti kroz **Services (services.msc)** da li je **MongoDB Server** pokrenut.

### Linux (Ubuntu/Debian)

1. Dodati MongoDB repozitorijum i GPG ključ:

```bash
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
```

```bash
echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
```

2. Ažuriranje paketa i instalacija:

```bash
sudo apt update
sudo apt install -y mongodb-org
```

3. Pokretanje i omogućavanje MongoDB servera:

```bash
sudo systemctl start mongod
sudo systemctl enable mongod
```

4. Provera statusa:

```bash
sudo systemctl status mongod
```

5. Instalacija MongoDB Compass-a (opciono):

🔗 [Preuzimanje MongoDB Compass-a](https://www.mongodb.com/try/download/compass)

Preuzeti .deb paket → instalirati komandom:

```bash
sudo dpkg -i mongodb-compass*.deb
sudo apt --fix-broken install
```

---

## Pokretanje MongoDB servera na Linuxu

```bash
sudo systemctl start mongod
```

Pokretanje konzolnog mongo shell-a (ako želite CLI pristup bazi):

```bash
mongosh
```

---

## Rad sa bazom podataka (CLI ili Compass)

### Kreiranje baze i kolekcije:

```js
use primerBaza
```

```js
db.createCollection("korisnici")
```

### Unos podataka:

```js
db.korisnici.insertOne({ ime: "Marko", prezime: "Marković", godine: 25 })
```

## Korišćenje Compass aplikacije:

1. Klik na **Add new connection**
2. (Opciono) Davanje imena konekciji, ako se ne doda biće _localhost:27017_
3. U gornjem desnom uglu klik na dugme **Create database**
4. Davanje imena bazi(Database Name), npr. primerBaza
5. Davanje imena kolekciji(Collection) baze, npr. korisnici
6. Dodavanje podataka kolekciji se može izvršiti klikom na dugme **Import data** na sredini ekrana, ili malo iznad na **Add data**. U slučaju **Import data** dodavanje se vrši pomoću JSON ili CSV fajla, dok kod dugmeta **Add data** dodavanje moguće izvršiti na isti taj način, ali i ručno klikom na **Insert document** u padajućem meniju.
7. Ukoliko se izabere ručno dodavanje, moraće biti upisani svi podaci posebno za svaku osobu:
```
{
  {
    "_id": {
    "$oid": "68518a6f95486cb5a86f8e6b"
  },
  "ime": "Pera",
  "prezime": "Perić",
  "godine": 22
  }
}
```
---

## Povezivanje sa .NET Core (C#)

1. Napraviti novi projekat:

```bash
dotnet new console -n MongoDBExample
cd MongoDBExample
```

2. Instalirati MongoDB driver:

```bash
dotnet add package MongoDB.Driver
```

3. Primer povezivanja:

```csharp
using MongoDB.Bson;
using MongoDB.Driver;

var connectionString = "mongodb://localhost:27017";
var client = new MongoClient(connectionString);
var database = client.GetDatabase("primerBaza");
var collection = database.GetCollection<BsonDocument>("korisnici");

var document = new BsonDocument
{
    { "ime", "Ana" },
    { "prezime", "Anić" },
    { "godine", 30 }
};

collection.InsertOne(document);
Console.WriteLine("Uspešno unet dokument!");
```

4. Pokretanje projekta:

```bash
dotnet run
```

Ako je sve uspešno, podaci će biti uneti u kolekciju **korisnici**.

---

Za dodatna podešavanja i napredne opcije preporučuje se zvanična dokumentacija:  
🔗 [MongoDB Documentation](https://www.mongodb.com/docs/)