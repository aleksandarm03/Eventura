# Toast Notifikacije - SignalR

## Pregled

Zamenili smo osnovne `Alert` notifikacije sa modernim, animiranim toast notifikacijama koje se prikazuju na vrhu ekrana.

## Karakteristike

### 🎨 **Vizuelni dizajn**
- **Animirane notifikacije** - glatke animacije ulaska i izlaska
- **Različite boje** za različite tipove notifikacija
- **Ikone** za svaki tip notifikacije
- **Moderni izgled** sa zaobljenim ivicama i senkama
- **Responsive dizajn** koji se prilagođava različitim veličinama ekrana

### 📱 **Tipovi notifikacija**

| Tip | Boja | Ikona | Opis |
|-----|------|-------|------|
| `success` | Zelena (#4CAF50) | ✅ | Uspešne operacije |
| `error` | Crvena (#F44336) | ❌ | Greške i upozorenja |
| `warning` | Narandžasta (#FF9800) | ⚠️ | Upozorenja |
| `ticket_confirmation` | Plava (#2196F3) | 🎫 | Potvrde kupovine karata |
| `event_reminder` | Ljubičasta (#9C27B0) | ⏰ | Podsetnici za događaje |
| `event_update` | Siva (#607D8B) | 📢 | Ažuriranja događaja |
| `info` | Plava (#2196F3) | ℹ️ | Opšte informacije |

### ⚡ **Funkcionalnosti**
- **Automatsko zatvaranje** nakon određenog vremena
- **Ručno zatvaranje** klikom na X dugme
- **Više notifikacija** mogu biti prikazane istovremeno
- **Globalno dostupan** kroz `global.showToast()`
- **Custom hook** `useToast()` za lakše korišćenje

## Korišćenje

### 1. Osnovno korišćenje

```javascript
// Direktno kroz global funkciju
global.showToast({
    title: 'Uspešno!',
    message: 'Vaša karta je uspešno kupljena',
    type: 'ticket_confirmation',
    duration: 5000
});
```

### 2. Korišćenje custom hook-a

```javascript
import useToast from '../hooks/useToast';

const MyComponent = () => {
    const { showSuccess, showError, showTicketConfirmation } = useToast();

    const handlePurchase = () => {
        // Neka logika...
        showTicketConfirmation('Karta kupljena!', 'Uspešno ste kupili kartu za događaj');
    };

    return (
        // JSX
    );
};
```

### 3. Različiti tipovi

```javascript
const toast = useToast();

// Uspešne operacije
toast.showSuccess('Uspešno!', 'Operacija je završena');

// Greške
toast.showError('Greška!', 'Došlo je do greške');

// Podsetnici
toast.showEventReminder('Podsetnik', 'Događaj počinje za 1h');

// Ažuriranja
toast.showEventUpdate('Ažuriranje', 'Događaj je ažuriran');
```

## Komponente

### CustomToast.js
Glavna komponenta za prikaz pojedinačne notifikacije.

**Props:**
- `visible` - da li je notifikacija vidljiva
- `title` - naslov notifikacije
- `message` - poruka notifikacije
- `type` - tip notifikacije (određuje boju i ikonu)
- `duration` - trajanje u milisekundama
- `onClose` - callback funkcija za zatvaranje

### ToastManager.js
Upravlja više notifikacija istovremeno.

**Funkcionalnosti:**
- Automatsko dodavanje ID-ja za svaku notifikaciju
- Upravljanje životnim ciklusom notifikacija
- Globalno dostupan kroz `global.showToast`

### useToast.js
Custom hook za lakše korišćenje.

**Metode:**
- `showToast()` - osnovna metoda
- `showSuccess()` - za uspešne operacije
- `showError()` - za greške
- `showWarning()` - za upozorenja
- `showInfo()` - za opšte informacije
- `showTicketConfirmation()` - za potvrde karata
- `showEventReminder()` - za podsetnike
- `showEventUpdate()` - za ažuriranja

## Integracija sa SignalR

Toast notifikacije su automatski integrisane sa SignalR servisom:

```javascript
// U signalRService.js
showNotificationAlert(notification) {
    if (typeof global !== 'undefined' && global.showToast) {
        const type = this.getNotificationType(notification);
        global.showToast({
            title: notification.title || 'Notifikacija',
            message: notification.message || 'Imate novu notifikaciju',
            type: type,
            duration: 5000
        });
    }
}
```

## Automatsko određivanje tipa

SignalR servis automatski određuje tip notifikacije na osnovu sadržaja:

- **ticket_confirmation** - ako sadrži "karta" ili "ticket"
- **event_reminder** - ako sadrži "podsetnik" ili "reminder"
- **event_update** - ako sadrži "ažuriranje" ili "update"
- **error** - ako sadrži "greška" ili "error"
- **success** - ako sadrži "uspešno" ili "success"
- **info** - za sve ostale slučajeve

## Prednosti u odnosu na Alert

1. **Lepši izgled** - moderniji dizajn
2. **Bolje UX** - ne blokira interfejs
3. **Više notifikacija** - mogu se prikazati istovremeno
4. **Animirane** - glatke animacije
5. **Konfigurabilne** - različiti tipovi i boje
6. **Responsive** - prilagođava se različitim ekranima
7. **Automatsko zatvaranje** - ne zahteva korisničku interakciju
8. **Globalno dostupan** - lako korišćenje iz bilo koje komponente 