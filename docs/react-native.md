# Instalacija i podešavanje React Native okruženja

## Uvod

**React Native** je open-source framework koji je razvila kompanija **Meta (Facebook)** i omogućava razvoj mobilnih aplikacija za **Android** i **iOS** pomoću **JavaScript-a** i **React-a**.

Glavna ideja jeste da se kod napiše **jednom**, a da može da se pokrene na više uređaja, nezavisno od operativnog sistema.

### Razlika između React i React Native-a

Jednostavno, **React** se koristi za izradu **web stranica**, dok se **React Native** koristi za izradu **mobilnih aplikacija**. Razlika postoji i u korišćenim komponentama. Na primer, kod React Native-a `<View>` komponenta služi za pravljenje kontejnera i ekvivalent je `<div>` komponenti u React-u.

## Instalacija

### 1. Node.js

Prvo što treba da uradimo jeste da instaliramo **Node.js** (čime će automatski biti instaliran i **npm** - Node Packet Manager), što je neophodno za razvoj aplikacije.

🔗 [Preuzmite Node.js](https://nodejs.org/en/download)

Preporučuje se instalacija poslednje verzije (npr. **v24.2.0**) i izbor opcije **Windows Installer (.msi)** ukoliko koristite Windows.

Nakon pokretanja instalacije:

1. Klik **Next**
2. Štiklirati **I accept the terms in the Licence Agreement** → **Next**
3. Izabrati lokaciju za instalaciju → **Next**
4. **Next** → štiklirati opciju (Automatska instalacija potrebnih alatki) → **Next**
5. **Install** → **Finish**

Za proveru instalacije, otvorite **PowerShell** ili **CMD** i unesite sledeće komande:

```bash
node -v
npm -v
```

Ako su prikazane verzije, instalacija je uspešna.

### 2. Kreiranje aplikacije u Visual Studio Code okruženju

Pre pravljenja i pokretanja aplikacije koristićemo i **Expo** okruženje. **Expo Go** je aplikacija dostupna na **Google Play** i **App Store-u**. Preporuka je da se prijavite svojim emailom.

Nakon otvaranja **Visual Studio Code-a**, potrebno je:

1. Otvoriti folder gde ćemo smestiti aplikaciju (npr. `C:\Users\User\Desktop\React Native`).
2. Otvoriti terminal (**Terminal → New Terminal** ili **CTRL + \`**).

#### Instalacija Expo CLI

```bash
npm install --global expo-cli
```

#### Kreiranje nove aplikacije

```bash
npx create-expo-app@latest --template blank
```

* Kada se zatraži naziv projekta, unesite npr. `my-app`, ili ostavite predloženi naziv.
* Kada se instalacija završi, prebacite se u direktorijum projekta:

```bash
cd my-app
```

#### Pokretanje aplikacije

```bash
npx expo start
```
Ovom komandom se pokrece **Metro bundler** i otvoriće se novi tab u tvom browseru.

Ako Windows Defender traži dozvolu za mrežni pristup → kliknuti **Allow access**.

Na terminalu će se prikazati **QR kod** koji možete skenirati pomoću **Expo Go** aplikacije.

## Prikaz aplikacije

Kada se aplikacija pokrene, trebalo bi biti ispisano:

> "Open up App.js to start working on your app!"

U fajlu **App.js** možemo videti sledeći kod:

```javascript
export default function App() {
    return (
        <View style={styles.container}>
            <Text>Open up App.js to start working on your app!</Text>
            <StatusBar style="auto" />
        </View>
    );
}
```

Ukoliko promenite sadržaj `<Text>` elementa, promena će odmah biti prikazana na vašem telefonu.

#### Česte greške prilikom instalacije i pokretanja aplikacije

1. 
```bash
expo-cli: command not found
```
* Ovo znaci da `expo-cli` nije globalno instaliran. Rešenje je da se ponovo okrene komanda
```bash
npm install --global expo-
```
* Ova greska moze da se dogodi i kada npm nije pravilno instaliran pa je potrebno ponoviti postupak instalacije.

2.
```bash
Error: Cannot find module 'expo'
expo command not recognized
```
* Ovo znaci da projekat nije pravilno kreiran ili niste u direktorijumu projekta. Rešenje je da se premestite u direktorijum u kojem se nalazi projekat.

3.
```bash
npx: installed 1 in Xs
```
* npx pokušava da koristi cache a CLI nije dostupan. Rešenje je pokretanje sledece komande:
```bash
npx create-expo-app@latest my-app
```
* my-app zameni sa nazivom projekta

4.
```bash
TypeError: Cannot read property 'xyz' of undefined
```
* Ovaj problem se dešsava prilikom izmene koda, uzrok je nepostojeći objekat na koji referencira kod. Rešenje:
- Pogledaj App.js i proveri da li koristiš sve promenljive koje su prethodno definisane.
- Koristi console.log() za proveru vrednosti.

5.
```bash
Connection refused 
Tunnel not working 
``` 
(prilikom pokretanja)

* Problemi sa Expo tunelom (npr. nestabilna mreža, proxy, VPN). Rešenje je na sajtu izabrati:

→ Connection > promeni iz tunnel u LAN ili localhost.


## Pomoćne ekstenzije

📦 **ES7+ React/Redux/React-Native snippets**
*(publisher: dsznajder)*

Ekstenzija koja olakšava pisanje React koda. Na primer, unosom:

```plaintext
imr
```

automatski se generiše:

```javascript
import React from "react";
```
