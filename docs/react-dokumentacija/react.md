# React projektna dokumentacija
## 🧩 Uvod u React

React je **JavaScript biblioteka** koja omogućava izgradnju **korisničkog interfejsa (UI)**, ponajviše za **web aplikacije**.

Koristan je za razvoj **Single Page aplikacija (SPA)**, tj. aplikacija koje ne zahtevaju ponovno učitavanje stranice da bi se sam sadržaj stranice promenio već ta jedna strana dinamički učitava komponente naše aplikacije, kao i posedovanje više stranica da bi korisnik dobio neophodne informacije. Kako bi se React savladao, neophodno je prethodno znanje na području **HTML-a**, **CSS-a** i **JavaScript-a**.

Bazira se na:

- **JSX (JavaScript XML)** – Predstavlja kombinaciju JavaScript-a i HTML-a u jednom fajlu.
- **Komponente** – Celokupni rad u React okruženju se svodi na pravljenje komponenata, odnosno komponente predstavljaju osnovni gradivni blok. Omogućavaju ponovnu upotrebu koda i bolje snalaženje kada imamo više stavki za uraditi, jer onda možemo svaki deo sajta predstaviti kao posebnu komponentu. 
- **Svojstva** – Imaju ulogu da; pošto je React deklarativan (odnosno uloga nas kao korisnika jeste da mu predočimo šta želimo da se dogodi ali ne i korak po korak kako da nešto uradimo, a uloga sistema je da se pobrine za način na koji će to uraditi), prenesu podatke iz roditeljske komponente u drugu.
- **Stanje** – Pruža komponentama mogućnost da zapamte sve klikove, korisničke unose...
- **Virtual DOM** – Opcija koja omogućava korisniku da odmah nakon čuvanja svog koda ima uvid u promene aplikacije, bez ponovnog učitavanja stranice.

Kako bismo bili spremni za rad u React-u, neophodno je da posedujemo:

-	**Node.js i npm (Node Package Manager)**, za samu instalaciju paketa i pokretanje korisničke aplikacije.
-	**Babel** koji prevodi JSX (JavaScript XML, koji predstavlja sintaksni dodatak JavaScript-u u kom pruža mogućnost pisanja HTML-a unutar JavaScript koda, što nas lišava kodova sa previše linija) u JavaScript tako da svaki pretraživač može da ga razume.
-	**Create React App** koji nam postavlja projekat sa podešenim stavkama unapred.

React je brz i jednostavan za učenje, tutorijali i kursevi su svuda dostupni i postoji veliki broj gotovih alata i biblioteka za korišćenje.

## 🛠️ Instalacija
# Windows
Za početak, neophodno je instalirati Node.js i npm sa njihovog sajta https://nodejs.org/en/download.

![Instalacija](instalacija.PNG)
Nakon instalacije Node.js, npm takođe biva instaliran. 

Ukoliko želimo da proverimo da li je instalacija bila uspešna, ili da proverimo verziju našeg node-a i npm-a, uradićemo to na sledeći način:

---
    node -v
    npm -v
---
# Linux
Neophodno je instalirati Node.js putem linka koji se nalazi u odeljku "Windows", samim tim bi trebalo da Vam je i npm biti instaliran (pogledati naredne korake ukoliko nije).
Neophodno je potom otvoriti terminal i ukucati komande:

---
    sudo apt update
    sudo apt install nodejs
---
Kako biste proverili da li je uspešno instaliran, ukucajte komandu:

---
    node -v
    npm -v
---

Zatim je neophodno instalirati npm, ukoliko prilikom komande npm -v niste dobili povratnu informaciju.

---
    sudo apt install npm
---

## 🛠️ Pokretanje development servera

# Windows
Kako bi pokretanje frontend projekata, kao i React aplikacija, bilo lakše i brže, koristi se Vite dev server. Sve što je neophodno da biste započeli jeste da na svom računaru pokrenete Command Prompt i da se nalazite u željenom direktorijumu ili nekom napravljenom da biste smestili sve fajlove vezane za React aplikaciju, a to je u slučaju sa slike Desktop.

![cmd](cmd.PNG)

Nakon toga je neophodno iskucati sledeću komandu nakon čega ćete imati priliku da nazovete svoj projekat. Preporuka je da naziv projekta bude usko vezan sa temom projekta.

---
    npm create vite@latest
---

![projectname](projectName.PNG)

Nakon što projekat dobije naziv, sledeća opcija je biranje framework-a, tu izaberite opciju React jer Vam je on neophodan, a odabir se vrši korišćenjem gornje i donje strelice na tastaturi i klikom na ENTER dugme.

![react](react.PNG)

U sledećem odabiru je bitno izabrati JavaScript opciju.

![js](js.PNG)

Neophodno je zatim prebaciti se iz trenutnog direktorijuma u direktorijum čiji ste naziv osmislili u prethodnom koraku i pokrenuti komandu **code .** koja će Vas direktno odvesti u Visual Studio Code u kome nastavljamo dalji rad.

![code](code.PNG)


Nakon što ste otvorili Visual Studio Code, neophodno je otvoriti terminal, ukoliko već nije otvoren, i uneti komandu:

---
    npm run dev
---

![rundev](rundev.PNG)

Adresa koja je zabeležena u Local delu na dnu terminala je adresa koju ćete uneti u željeni pretraživač, koja će Vam kasnije omogućiti da prilikom svake sačuvane promene odmah vidite rezultat vašeg koda. Evo primera urađenog koda:
![kod](kod.PNG)
Svaki kod se piše u fajlovima koji su u .jsx formatu, a neophodno je sadržati i HTML fajl koji ćete povezati putem navedenog id-a, a pored toga i CSS fajl koji će sadržati određene korekcije koje se tiču vizuelnog izgleda (fonta, boje, parametara širine i visine slike, itd.). A evo kako isti kod izgleda u pretraživaču:
![localhost](localhost.PNG)
# Linux

Sledeća komanda će kreirati folder sa imenom koje navodite sa svim fajlovima neophodnim za jedan projekat u React-u.

---
    npx create-react-app nazivFoldera
---
Neophodno je biti u tom folderu kako biste pokrenuli Vite.

---
    cd nazivFoldera
---
Pokrećemo server:
---
    npm start
---

## 🧩 Preporučene VS Code ekstenzije za React razvoj

Sledeće ekstenzije koje Vam pruža Visual Studio Code će Vam dodatno omogućiti efikasniji rad na React aplikaciji i čitljiviji prikaz koda:
-	**ESLint**, koja prikazuje greške u realnom vremenu
-	**npm Intellisense**, koja predlaže npm pakete tokom importovanja
-	**Prettier – Code Formatter**, koja Vam pruža formatiranje koda radi lakšeg snalaženja

Klikom na izabranu ekstenziju pojavljuje Vam se Install opcija, koja će se automatski aktivirati nakon instalacije.


