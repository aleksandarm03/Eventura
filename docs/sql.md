# SQL

SQL (engl. Structured Query Language) baze podataka predstavljaju sistem za čuvanje, organizaciju i upravljanje podacima u strukturiranom formatu. One omogućavaju korisnicima i aplikacijama da lako pristupaju podacima, menjaju ih, brišu ili dodaju nove, koristeći standardizovane SQL naredbe.

Relacione baze podataka, kao što je MariaDB, organizuju podatke u tabele koje su međusobno povezane preko ključeva. Svaka tabela sadrži redove (podatke) i kolone (atribute), što omogućava jasno definisanu strukturu i logičke veze između podataka.

Zašto koristimo SQL baze u ovom projektu:

- Strukturisano čuvanje podataka: entiteti kao što su korisnici, resursi, događaji i rezervacije mogu se organizovati u jasno definisane tabele.
- Logičke veze između entiteta: na primer, povezivanje dobavljača sa konkretnim resursima i vremenima.
- Efikasno pretraživanje i filtriranje: važno za kalendarske prikaze, sortiranje po lokaciji, dostupnosti i tipu resursa.
- Podršku za višekorisnički rad: backend (.NET Core) aplikacija koristi SQL upite za sinhronizaciju podataka između web i mobilnih korisnika.
- Skalabilnost i sigurnost: baza je spremna da podrži rast broja korisnika i događaja, uz jasno definisana pravila pristupa.

Ukratko: SQL baze čine temelj svake ozbiljne aplikacije koja radi s podacima, omogućavajući pouzdan, organizovan i bezbedan rad sa informacijama.

Za potrebe lokalnog razvoja aplikacije koristićemo MariaDB relacionu bazu podataka otvorenog koda, kompatibilnu sa MySQL-om.

---

## Koraci za instalaciju na Windows operativnom sistemu:

**Preuzimanje instalacije**

- Posetite zvaničnu stranicu za preuzimanje: [https://mariadb.org/download/](https://mariadb.org/download/)
- Izaberite najnoviju verziju za Windows i preuzmite `.msi` instalacioni paket.

**Tokom instalacije:**

- Ostavite podrazumevane opcije za većinu koraka.
- Postavite root lozinku koja će se koristiti za pristup bazi.

**Završetak**

- Nakon završetka instalacije, MariaDB servis će automatski biti pokrenut i spreman za upotrebu.

---

## Podešavanje pristupa

Nakon uspešne instalacije MariaDB servera, neophodno je podesiti pristup bazi kako bi aplikacije mogle sigurno da koriste podatke.

**Korisničko ime i lozinka**

- Root korisnik:  
Tokom instalacije kreirali ste *root* nalog sa jakom lozinkom. Root je administratorski nalog sa punim pristupom i koristi se samo za administrativne zadatke.

- Kreiranje korisnika za aplikaciju:  
Preporučuje se da napravite poseban korisnički nalog sa odgovarajućim pravima za aplikaciju.

- Otvorite Command Prompt (CMD) na Windows-u i povežite se na MariaDB server komandom:

```bash
mariadb -u root -p
```

(ili ako nije dostupno, koristite)

```bash
mysql -u root -p
```

- Unesite root lozinku kada se to zatraži.

- Kada ste povezani, unesite sledeće komande (zamenite `ime_baze` i `lozinka` odgovarajućim vrednostima):

```sql
CREATE USER 'appuser'@'localhost' IDENTIFIED BY 'lozinka';
GRANT ALL PRIVILEGES ON ime_baze.* TO 'appuser'@'localhost';
FLUSH PRIVILEGES;
```

**Napomena:**  
Pre nego što korisnik `appuser` može pristupiti bazi, potrebno je da baza `ime_baze` postoji.

Ako još nije kreirana, možete to uraditi komandom:

```sql
CREATE DATABASE ime_baze;
```

Izlaz iz MariaDB konzole:

```sql
exit;
```

---

## Preporučeni alati za rad sa bazom

Rad sa bazom može biti mnogo jednostavniji i pregledniji korišćenjem grafičkih alata (GUI klijenata) ili dodataka za VS Code. Evo nekih popularnih:

**HeidiSQL**

Besplatan i lagan GUI klijent za Windows, odličan za upravljanje MariaDB bazama.  
[https://www.heidisql.com/](https://www.heidisql.com/)

**DBeaver**

Višenamenski alat sa podrškom za mnoge baze, dostupan za Windows, Mac i Linux.  
[https://dbeaver.io/](https://dbeaver.io/)

**MySQL Workbench**

Zvanični MySQL alat koji radi i sa MariaDB (uz neke ograničene funkcije).  
[https://dev.mysql.com/downloads/workbench/](https://dev.mysql.com/downloads/workbench/)


### VS Code ekstenzije

**SQLTools**

Popularna ekstenzija za povezivanje i rad sa SQL bazama direktno iz VS Code.  
 *SQLTools – VS Code Marketplace*
