# Rešavanje problema sa ADB povezivanjem (Android USB debugging)

Ako prilikom pokretanja komande `adb devices` vidiš poruke:
- `no permissions (missing udev rules? ...)`
- `unauthorized`

evo kako da rešiš problem:

---

## 1. Instaliraj adb (ako već nisi)
```bash
sudo apt install adb
```

## 2. Proveri da li je telefon prepoznat
```bash
adb devices
```
- Ako vidiš `no permissions` ili `unauthorized`, nastavi dalje.

## 3. Reši 'no permissions' (udev rules)
```bash
sudo apt install android-sdk-platform-tools-common
sudo udevadm control --reload-rules
sudo udevadm trigger
sudo usermod -aG plugdev $LOGNAME
```
- Isključi i ponovo priključi telefon na USB.

## 4. Reši 'unauthorized'
- Na telefonu će se pojaviti prozor "Allow USB debugging?"
  - Klikni **Allow** (ili **Dozvoli**).
- Ako se ne pojavi:
  - Idi u **Settings > Developer options > Revoke USB debugging authorizations**.
  - Isključi i ponovo uključi **USB debugging**.
  - Isključi i ponovo priključi telefon.

## 5. Proveri ponovo
```bash
adb devices
```
- Trebalo bi da vidiš svoj uređaj sa statusom `device`.

## 6. Pokreni build
```bash
npx expo run:android
```

---

## Dodatni saveti
- Koristi originalni USB kabl (neki kablovi su samo za punjenje).
- Ako koristiš USB hub, probaj direktno na računar.
- Ako i dalje ne radi, restartuj računar i telefon.

---

**Ova uputstva važe za Ubuntu/Linux. Za Windows/Mac postupak je sličan, ali se drajveri instaliraju drugačije.** 