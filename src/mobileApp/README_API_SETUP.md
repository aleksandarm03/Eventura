# API Setup Instructions

## Kako da podesiš svoju IP adresu

### 1. Kreiraj .env fajl
U `src/mobileApp/` direktorijumu kreiraj fajl `.env` sa sledećim sadržajem:

```
API_URL=http://TVOJA_IP_ADRESA:5176
```

### 2. Pronađi svoju IP adresu

#### Windows:
```bash
ipconfig
```
Traži "IPv4 Address" - to je tvoja lokalna IP adresa.

#### Linux/Mac:
```bash
ip a
```
ili
```bash
ifconfig
```

### 3. Primeri .env fajla

#### Za fizički telefon na istoj WiFi mreži:
```
API_URL=http://192.168.1.100:5176
```

#### Za Android emulator:
```
API_URL=http://10.0.2.2:5176
```

#### Za iOS simulator:
```
API_URL=http://localhost:5176
```

#### Za produkciju:
```
API_URL=https://moj-api.com
```

### 4. Restartuj Expo
Nakon kreiranja .env fajla, restartuj Expo:
```bash
npx expo start --tunnel
```

### 5. Proveri da li radi
- Otvori Swagger u browser-u na telefonu: `http://TVOJA_IP:5176/swagger`
- Ako radi, API je dostupan

## Troubleshooting

### Problem: "Network request failed"
- Proveri da li je backend pokrenut
- Proveri da li je IP adresa ispravna
- Proveri da li su telefon i računar na istoj mreži

### Problem: Backend nije dostupan
- Proveri da li backend sluša na 0.0.0.0:5176
- Proveri firewall podešavanja

### Problem: .env se ne čita
- Proveri da li je .env fajl u src/mobileApp/ direktorijumu
- Proveri da li je format ispravan (nema razmake oko =)
- Restartuj Expo nakon kreiranja .env fajla 