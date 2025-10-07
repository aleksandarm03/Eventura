# Instalacija i podešavanje .NET Core okruženja

##  Uvod

**.NET Core** je besplatna, open-source, višeplatformska razvojna platforma razvijena od strane Microsoft-a. Koristi se za izgradnju različitih aplikacija – od web API-ja, desktop aplikacija, mikroservisa, do cloud rešenja.

U ovom projektu .NET Core koristimo za backend deo aplikacije zbog njegove:
- Visoke performanse
- Podrške za više operativnih sistema (Windows, Linux, macOS)
- Integracije sa alatima kao što su Visual Studio Code i Git

---

## Instalacija .NET SDK-a

Prvi korak u podešavanju razvojnog okruženja je instalacija .NET Core Software Development Kit-a (SDK), koji obuhvata sve neophodne alate za razvoj, kompajliranje i pokretanje .NET Core aplikacija.

### 1. Odredi verziju

Naš projekat koristi **.NET SDK verziju 9.0**.

### 2. Preuzmi i instaliraj

Idi na zvanični Microsoft sajt:

🔗 [Download .NET SDK](https://dotnet.microsoft.com/en-us/download)

Izaberi verziju za svoj operativni sistem (Windows / Linux / macOS) i instaliraj SDK.

---

##  Verifikacija instalacije

Nakon instalacije, proveri da li je uspešno instalirano pokretanjem sledece komande u bash-u:

`dotnet --version`

Očekivani rezultat:

9.0.xxx
(`xxx` označava tačnu verziju build-a .NET SDK-a koja zavisi od trenutka instalacije (npr. `9.0.100`)). 

Ako dobiješ grešku da dotnet nije prepoznata komanda, restartuj terminal ili proveri da li je .NET dodat u PATH. 
(Ukoliko `dotnet`  nije dodata u `PATH` promenljivu; možeš je manuelno dodati tako što odeš u **System Environment Variables** → **Path** → **Edit** → **New**, nalepiš putanju do instaliranog .NET SDK-a (npr. `C:\Program Files\dotnet`), pa klikneš **OK**.)

---

## Pokretanje aplikacije
Za pokretanje backend aplikacije koristi sledeću komandu u glavnom direktorijumu projekta (gde se nalazi .csproj fajl):

`dotnet run`

Aplikacija će se build-ovati i automatski pokrenuti. U terminalu ćeš videti poruku sličnu(u slučaju pokretanja **web aplikacije**):

`Now listening on: http://localhost:5000`

`Application started. Press Ctrl+C to shut down.`

Ako je u pitanju **konzolna aplikacija**, rezultat će biti prikazan direktno u terminalu (npr. ispis "Dokumentacija za .NET Core").


## Preporučeni alati za Visual Studio Code
Za razvoj .NET aplikacija u Visual Studio Code-u, preporučujemo sledeće ekstenzije:

C# (od Microsoft-a)
Omogućava IntelliSense, debugging, refactoring, itd.

.NET Install Tool (za VS Code)
Pomaže kod instalacije i detekcije tačne verzije .NET SDK-a.

## Praktični saveti za razvoj i testiranje
Za testiranje okruženja i učenje rada sa .NET Core platformom, preporučuje se pravljenje jednostavne konzolne aplikacije. To je dobar način da proverite da li sve radi kako treba i da steknete osnovno razumevanje načina na koji funkcioniše .NET razvoj.

# Kreiranje testne konzolne aplikacije
Otvorite terminal u Visual Studio Code-u (Terminal → New Terminal).

Pokrenite sledeću komandu da napravite novi projekat:

`dotnet new console -n TestnaAplikacija`

Pređite u novokreirani direktorijum:

`cd TestnaAplikacija`

Pokrenite aplikaciju:

`dotnet run`

Treba da dobijete ispis:

`Hello World!`

#  Nadogradnja aplikacije i organizacija koda

Kako projekat raste, preporučuje se razdvajanje koda u više klasa i fajlova radi bolje preglednosti.

- Nove klase se kreiraju desnim klikom → **New File** → npr. `Klasa.cs`.
- Više povezanih klasa može se organizovati u podfoldere (npr. `Modeli`, `Servisi`).
- Da bi se klasama iz podfoldera pristupalo, koristi se `namespace`, a u glavnim fajlovima se doda `using`.

Ovakva struktura olakšava održavanje i dalje proširivanje aplikacije.