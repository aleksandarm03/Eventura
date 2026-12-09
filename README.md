[BACKEND](http://softeng.pmf.kg.ac.rs:11022/)

[WEB APLIKACIJA](http://softeng.pmf.kg.ac.rs:11023/)

[MOBILNA APLIKACIJA](http://softeng.pmf.kg.ac.rs:11024/)


# Eventura - Platforma za Upravljanje Događajima

Eventura je sveobuhvatna platforma za upravljanje događajima koja se sastoji od backend API-ja, web frontend-a i mobilne aplikacije. Platforma omogućava kreiranje, upravljanje i rezervaciju događaja sa naprednim funkcionalnostima kao što su upravljanje resursima, sistem karata, notifikacije i integracija sa platnim sistemima.

## 🏗️ Arhitektura Projekta

```
eventura/
├── src/
│   ├── backend/           # .NET 8 Web API
│   ├── frontend/          # React + Vite Web Aplikacija
│   └── mobileApp/         # React Native + Expo Mobilna Aplikacija
```

## 📋 Preduslovi

### Opšti Preduslovi
- **Git** - za kloniranje repozitorijuma
- **Node.js** (verzija 18 ili novija)
- **npm** ili **yarn** package manager
- **MongoDB** (verzija 5.0 ili novija)

### Backend Preduslovi
- **.NET 8 SDK** - [Preuzmi ovde](https://dotnet.microsoft.com/download/dotnet/8.0)
- **Visual Studio 2022** ili **Visual Studio Code** sa C# ekstenzijom

### Frontend Preduslovi
- **Node.js** (verzija 18 ili novija)
- **npm** ili **yarn**

### Mobilna Aplikacija Preduslovi
- **Node.js** (verzija 18 ili novija)
- **Expo CLI** - `npm install -g @expo/cli`
- **Android Studio** (za Android development)
- **Xcode** (za iOS development, samo na macOS)

## 🚀 Brzo Pokretanje

### 1. Kloniranje Repozitorijuma

```bash
git clone <repository-url>
cd eventura
```

### 2. Baza i test podaci

Potreban je MongoDB na `localhost:27017`, na primer preko Docker-a:

```bash
docker run -d --name eventura-mongo -p 127.0.0.1:27017:27017 -v eventura-mongo-data:/data/db mongo:7
```

Test podaci (nalozi za sve četiri uloge, događaji, promo kod i resurs). **Skripta briše postojeće podatke u bazi `EventuraDb`.**

```bash
docker exec -i eventura-mongo mongosh --quiet EventuraDb < src/backend/DataBase_input/seed.js
```

Nalozi i lozinka su navedeni na vrhu skripte. Stariji `dummy_*.json` fajlovi ne odgovaraju trenutnim modelima.

### 3. Backend

Podešavanja su u `appsettings.json`; svako može da se prepiše promenljivom okruženja (`Sekcija__Kljuc`):

```bash
cd src/backend
export MongoDB__ConnectionString="mongodb://localhost:27017/"
export AppSettings__BaseUrl="http://localhost:11022"
export AppSettings__BaseUrlFrontend="http://localhost:3000"
dotnet run
```

Backend: `http://localhost:11022`

Sve rute zahtevaju JWT token, osim javnih (prijava i registracija, pregled događaja, prosečna ocena, kontakt forma, linkovi iz email poruka).

### 4. Web aplikacija

```bash
cd src/frontend/webApplicationEventura
npm install
echo "VITE_BACKEND_URL=http://localhost:11022" > .env.local
npm run dev
```

Web aplikacija: `http://localhost:3000`. Bez `VITE_BACKEND_URL` koristi se server na `softeng.pmf.kg.ac.rs`.

### 5. Mobilna aplikacija

```bash
cd src/mobileApp
npm install
cp setup.example.js setup.js
npm start
```

Adresa backend-a se upisuje u `setup.js` (ili `EXPO_PUBLIC_API_URL`). Na telefonu to mora biti IP adresa računara, a na Android emulatoru `http://10.0.2.2:11022`.

## 🔧 Detaljna Konfiguracija

### Backend Konfiguracija

#### MongoDB Setup
1. Instalirajte MongoDB Community Edition
2. Pokrenite MongoDB servis:
   ```bash
   # Ubuntu/Debian
   sudo systemctl start mongod
   
   # macOS
   brew services start mongodb-community
   
   # Windows
   net start MongoDB
   ```

3. Kreirajte bazu podataka:
   ```bash
   mongosh
   use EventuraDb
   ```

#### Environment Variables
Svaka vrednost iz `appsettings.json` može da se prepiše promenljivom okruženja ili u `src/backend/.env` fajlu (učitava ga `DotNetEnv`), u obliku `Sekcija__Kljuc`:

```env
MongoDB__ConnectionString=mongodb://localhost:27017/
MongoDB__DatabaseName=EventuraDb
Jwt__Key=vaš_jwt_ključ_ovde
Jwt__Issuer=Eventura
Braintree__MerchantId=vaš_merchant_id
Braintree__PublicKey=vaš_public_key
Braintree__PrivateKey=vaš_private_key
EmailSettings__FromEmail=vaš_email@example.com
EmailSettings__SmtpServer=smtp.gmail.com
EmailSettings__Port=587
EmailSettings__Username=vaš_email@example.com
EmailSettings__Password=vaš_app_password
```

#### JWT Konfiguracija
JWT ključ mora biti dovoljno dug i kompleksan za produkciju. Preporučeno je da koristite generator:

```bash
# Generisanje JWT ključa
openssl rand -base64 64
```

### Frontend Konfiguracija

#### Vite Konfiguracija
Vite je konfigurisan za optimalne performanse sa:
- Code splitting
- Tree shaking
- Asset optimizacija
- Development proxy

#### Environment Variables
Kreirajte `.env` fajl u `src/frontend/webApplicationEventura/`:

```env
VITE_BACKEND_URL=http://localhost:11022
VITE_APP_NAME=Eventura
```

### Mobilna Aplikacija Konfiguracija

#### Expo Konfiguracija
Aplikacija koristi Expo SDK 53 sa sledećim plugin-ovima:
- `expo-localization` - za lokalizaciju
- `expo-camera` - za skeniranje QR kodova
- `expo-maps` - za map funkcionalnosti

#### Platform Specifične Konfiguracije

**Android:**
- `package`: `com.eventura.mobile`
- `adaptiveIcon` konfigurisan
- `edgeToEdgeEnabled`: true

**iOS:**
- `bundleIdentifier`: `com.eventura.mobile`
- `supportsTablet`: true

## 📱 Funkcionalnosti

### Backend API
- **Autentifikacija** - JWT token sistem
- **Upravljanje Događajima** - CRUD operacije
- **Upravljanje Korisnicima** - registracija, login, profil
- **Sistem Karata** - kreiranje i upravljanje kartama
- **Upravljanje Resursima** - dodavanje i upravljanje resursima
- **Notifikacije** - SignalR real-time notifikacije
- **Platni Sistem** - Braintree integracija
- **Email Servis** - automatske notifikacije
- **Image Processing** - optimizacija i skaliranje slika

### Frontend Web Aplikacija
- **Responsive Design** - Material-UI komponente
- **Internacionalizacija** - podrška za više jezika
- **Real-time Updates** - SignalR integracija
- **Map Integracija** - Leaflet i Mapbox
- **Charts** - Chart.js integracija
- **PWA Features** - Service Worker, offline podrška

### Mobilna Aplikacija
- **Cross-platform** - React Native + Expo
- **Offline Support** - AsyncStorage
- **Camera Integration** - QR kod skeniranje
- **Push Notifications** - Expo notifications
- **Maps** - React Native Maps
- **Payment Integration** - Braintree Drop-in UI

## 🧪 Testiranje

### Backend Testiranje
```bash
cd src/backend
dotnet test
```

### Frontend Testiranje
```bash
cd src/frontend/webApplicationEventura
npm run lint
npm run build
```

### Mobilna Aplikacija Testiranje
```bash
cd src/mobileApp
npm run lint
expo doctor
```

## 🚀 Deployment

### Backend Deployment
1. Build aplikacije:
   ```bash
   dotnet publish -c Release -o ./publish
   ```

2. Deploy na server ili cloud platformu (Azure, AWS, etc.)

### Frontend Deployment
1. Build produkcijske verzije:
   ```bash
   npm run build:prod
   ```

2. Deploy `dist` folder na web server ili CDN

### Mobilna Aplikacija Deployment
1. Build za produkciju:
   ```bash
   expo build:android
   expo build:ios
   ```

2. Upload na Google Play Store ili Apple App Store

## 🔍 Troubleshooting i Debugovanje

### Česti Problemi

**Backend ne može da se poveže sa MongoDB:**
- Proverite da li je MongoDB pokrenut
- Proverite connection string u `.env` fajlu
- Proverite firewall podešavanja

**Frontend ne može da se poveže sa backend-om:**
- Proverite proxy konfiguraciju u `vite.config.js`
- Proverite da li backend radi na očekivanom portu
- Proverite CORS podešavanja

**Mobilna aplikacija ne može da se pokrene:**
- Proverite da li je Expo CLI instaliran
- Proverite Node.js verziju
- Proverite da li su svi dependencies instalirani

**Port konflikti:**
- Backend: 11022
- Frontend: 3000
- MongoDB: 27017



## 📚 Dodatni Resursi

- [.NET 8 Dokumentacija](https://docs.microsoft.com/en-us/dotnet/)
- [React Dokumentacija](https://reactjs.org/docs/)
- [React Native Dokumentacija](https://reactnative.dev/docs/)
- [Expo Dokumentacija](https://docs.expo.dev/)
- [MongoDB Dokumentacija](https://docs.mongodb.com/)
- [Material-UI Dokumentacija](https://mui.com/)

