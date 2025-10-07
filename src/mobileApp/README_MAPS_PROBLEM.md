# Problemi sa react-native-maps u Expo aplikacijama

## Problem

Kada koristiš biblioteku **react-native-maps** u Expo aplikaciji i pokrećeš aplikaciju preko **Expo Go** (npr. `expo start --tunnel`), možeš naići na sledeću grešku:

```
RNMapsAirModule could not be found. Verify that a module by this name is registered in the native binary...
```

## Zašto se ovo dešava?
- **Expo Go** aplikacija NE podržava sve native module, uključujući i `react-native-maps`.
- Expo Go je univerzalna aplikacija i ne može da sadrži sve native module zbog veličine i kompatibilnosti.
- Kada tvoja aplikacija pokuša da koristi native modul koji nije ugrađen u Expo Go, dobijaš gore navedenu grešku.

## Kako rešiti?

### 1. **Pravi development build (preporučeno)**

Umesto Expo Go, koristi **custom development build** koji sadrži sve tvoje native module.

#### Koraci:
1. Instaliraj EAS CLI (ako već nisi):
   ```bash
   npm install -g eas-cli
   ```
2. Instaliraj biblioteku:
   ```bash
   expo install react-native-maps
   ```
3. Napravi development build za Android:
   ```bash
   npx expo run:android
   ```
   ili za iOS:
   ```bash
   npx expo run:ios
   ```
   - Ovo će napraviti i instalirati build na tvoj telefon sa svim potrebnim native modulima.

#### Alternativa (cloud build):
   ```bash
   eas build --profile development --platform android
   ```
   - Prati link za preuzimanje APK fajla i instaliraj ga na telefon.

### 2. **Alternativna rešenja (ako ne želiš development build):**
- **Prikaz statične slike mape** (Google Static Maps, OpenStreetMap slika) – nije interaktivno.
- **Otvaranje lokacije u eksternoj mapi** (Google Maps, Apple Maps) preko linka.

## Dodatne napomene
- Ako koristiš Expo Go, NE MOŽEŠ koristiti `react-native-maps` ni druge native module koji nisu podržani.
- Development build omogućava hot reload, debug i sve Expo pogodnosti, ali sa podrškom za native module.
- Za svaki novi native modul, moraš ponovo napraviti development build.

## Reference
- [Expo dokumentacija za MapView](https://docs.expo.dev/versions/latest/sdk/map-view/)
- [Expo development build](https://docs.expo.dev/develop/development-builds/)

---

**Ukratko:**
- Ako želiš interaktivnu mapu u Expo aplikaciji, koristi development build!
- Expo Go je samo za osnovni razvoj bez dodatnih native modula. 