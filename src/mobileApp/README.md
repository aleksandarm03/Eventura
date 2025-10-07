# Eventura Mobile

Ovo je mobilna aplikacija napravljena u React Native (Expo) koja komunicira sa .NET (ASP.NET Core) backendom.

## Tehnologije

- React Native (Expo)
- ASP.NET Core Web API (.NET 9)
- MongoDB
- JWT autentifikacija

## Lokalne postavke

Da bi aplikacija mogla da se poveže sa vašim lokalnim backend serverom, potrebno je da podesite `.env`' fajl.

### 1. Kreiraj `.env` fajl u root folderu

U root folderu projekta (gde se nalazi `package.json`), napravi fajl `.env` sa sledećim sadržajem:

```env
API_URL=http://<tvoja-lokalna-ip-adresa>:5176
