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

### 2. Backend Setup

#### 2.1 Instalacija Dependencies
```bash
cd src/backend
dotnet restore
dotnet add package ime_paketa
```

#### 2.2 Konfiguracija Baze Podataka
1. Instalirajte MongoDB na vašem sistemu
2. Pokrenite MongoDB servis
3. Kreirajte `.env` fajl u `src/backend/` direktorijumu:

```env
MONGODB_CONNECTION_STRING=mongodb://localhost:27017/
MONGODB_DATABASE_NAME=EventuraDb
JWT_KEY=super_tajni_kljuc_za_jwt_1234567890
JWT_ISSUER=Eventura
BRAINTREE_MERCHANT_ID=c33wpcjngsnr8h8d
BRAINTREE_PUBLIC_KEY=786zs2fkxng7dp9y
BRAINTREE_PRIVATE_KEY=121a1bdc526a9de940a10aa0d7f1d089
EMAIL_FROM=eventura.kg@gmail.com
EMAIL_SMTP_SERVER=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USERNAME=eventura.kg@gmail.com
EMAIL_PASSWORD=zybm rmaa fxls erec
```

#### 2.3 Pokretanje Backend-a
```bash
dotnet run
```

Backend će biti dostupan na: `http://localhost:5176`
Swagger dokumentacija: `http://localhost:5176/swagger`

### 3. Frontend Setup

#### 3.1 Instalacija Dependencies
```bash
cd src/frontend/webApplicationEventura
npm install
```

#### 3.2 Konfiguracija
Proverite `vite.config.js` fajl i prilagodite proxy URL prema vašoj backend IP adresi:

```javascript
proxy: {
  '/api': 'http://localhost:5176'  // Promenite na vašu backend IP adresu
}
```

#### 3.3 Pokretanje Frontend-a
```bash
npm run dev
```

Frontend će biti dostupan na: `http://localhost:3000`

### 4. Mobilna Aplikacija Setup

#### 4.1 Instalacija Dependencies
```bash
cd src/mobileApp
npm install
```

#### 4.2 Konfiguracija
Proverite `config.js` fajl i prilagodite API URL prema vašoj backend IP adresi.

#### 4.3 Pokretanje Mobilne Aplikacije

**Za Android:**
```bash
npm run android
```

**Za iOS:**
```bash
npm run ios
```

**Za Web:**
```bash
npm run web
```

**Expo Development Server:**
```bash
npm start
```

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
Backend koristi `DotNetEnv` za učitavanje environment varijabli. Kreirajte `.env` fajl sa sledećim varijablama:

```env
# MongoDB
MONGODB_CONNECTION_STRING=mongodb://localhost:27017/
MONGODB_DATABASE_NAME=EventuraDb

# JWT
JWT_KEY=vaš_jwt_ključ_ovde
JWT_ISSUER=Eventura

# Braintree (Platni sistem)
BRAINTREE_MERCHANT_ID=vaš_merchant_id
BRAINTREE_PUBLIC_KEY=vaš_public_key
BRAINTREE_PRIVATE_KEY=vaš_private_key

# Email
EMAIL_FROM=vaš_email@example.com
EMAIL_SMTP_SERVER=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USERNAME=vaš_email@example.com
EMAIL_PASSWORD=vaš_app_password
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
VITE_API_BASE_URL=http://localhost:5176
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
- Backend: 5176
- Frontend: 3000
- MongoDB: 27017



## 📚 Dodatni Resursi

- [.NET 8 Dokumentacija](https://docs.microsoft.com/en-us/dotnet/)
- [React Dokumentacija](https://reactjs.org/docs/)
- [React Native Dokumentacija](https://reactnative.dev/docs/)
- [Expo Dokumentacija](https://docs.expo.dev/)
- [MongoDB Dokumentacija](https://docs.mongodb.com/)
- [Material-UI Dokumentacija](https://mui.com/)

