# OpenStreetMap Implementacija u Eventura Mobile App

## Pregled

Zamenili smo sistemske mape (`react-native-maps`) sa OpenStreetMap koristeći `react-native-webview` i `Leaflet` biblioteku. Ova implementacija nam daje:

- **Punu kontrolu nad mapom** - možemo prilagoditi izgled, stilove i funkcionalnost
- **Bolje performanse** - WebView je optimizovan za prikaz HTML sadržaja
- **Offline podršku** - možemo implementirati caching za tile-ove
- **Više opcija za customizaciju** - različiti tile provideri, stilovi, itd.

## Instalirani paketi

```bash
npm install react-native-webview
```

## Komponenta: OpenStreetMap.js

### Lokacija
`src/components/OpenStreetMap.js`

### Props

```javascript
<OpenStreetMap
  markers={[]}           // Niz markera za prikaz
  boundaries={[]}        // Niz granica (polygon-a)
  centerLat={44.7866}    // Početna latitude
  centerLng={20.4489}    // Početna longitude
  onMarkerPress={func}   // Callback za klik na marker
  style={object}         // Stilovi za komponentu
/>
```

### Struktura markera

```javascript
{
  lat: number,           // Latitude
  lng: number,           // Longitude
  naziv: string,         // Naziv markera
  opis: string,          // Opis markera
  customIcon: string,    // Base64 ikona (opciono)
  type: string           // Tip markera ('base', 'resource', 'fallback')
}
```

### Struktura granica

```javascript
{
  id: string,            // ID granice
  coordinates: [         // Niz koordinata
    { latitude: number, longitude: number }
  ],
  color: string,         // Boja granice
  name: string           // Naziv granice
}
```

## Integracija u EventDetails.js

### Prethodna implementacija
Koristili smo `react-native-maps` sa `MapView`, `Marker` i `Polygon` komponentama.

### Nova implementacija
Zamenili smo ceo deo sa mapom sa `OpenStreetMap` komponentom:

```javascript
// Prethodno
<MapView>
  <Marker coordinate={{...}} />
  <Polygon coordinates={...} />
</MapView>

// Sada
<OpenStreetMap
  markers={allMarkers}
  boundaries={boundaries}
  centerLat={centerLat}
  centerLng={centerLng}
  onMarkerPress={handleMarkerPress}
/>
```

## Funkcionalnosti koje su zadržane

✅ **Markeri iz baze** - svi markeri iz `event.lokacije[0].markeri` se prikazuju
✅ **Resursi sa koordinatama** - resursi sa `lat/lng` se prikazuju kao markeri
✅ **Custom ikone** - Base64 ikone se prikazuju kao custom markeri
✅ **Granice (polygon-i)** - sve granice se prikazuju sa bojama i transparencijom
✅ **Automatsko centriranje** - mapa se automatski centrira na markere/granice
✅ **Popup informacije** - klik na marker prikazuje naziv i opis
✅ **Fallback marker** - ako nema markera, prikazuje se lokacija događaja

## Dodatne funkcionalnosti

🆕 **OpenStreetMap tiles** - koristimo standardne OSM tile-ove
🆕 **Bolje performanse** - WebView je optimizovan za HTML sadržaj
🆕 **Više kontrolnih opcija** - zoom, pan, click events
🆕 **Custom stilovi** - možemo prilagoditi izgled mape
🆕 **Offline podrška** - možemo implementirati tile caching

## Event handling

### Marker click
```javascript
onMarkerPress={(marker, index) => {
  console.log('Marker pressed:', marker, index);
  // Dodajte svoju logiku ovde
}}
```

### Map click
```javascript
// Automatski se loguje u konzolu
// Možete dodati custom handler u OpenStreetMap komponenti
```

### Zoom change
```javascript
// Automatski se loguje u konzolu
// Možete dodati custom handler u OpenStreetMap komponenti
```

## Stilizacija

### CSS klase
- `.custom-marker-icon` - stilovi za custom ikone
- `.leaflet-popup-content` - stilovi za popup sadržaj
- `.leaflet-popup-content b` - stilovi za bold tekst u popup-u

### Boje
- Primarna boja: `#005D87` (Eventura brand)
- Granice: `#ff0000` (default) ili custom boja iz baze
- Transparencija granica: 20% (0.2 opacity)

## Troubleshooting

### WebView greške
- Proverite da li je `react-native-webview` instaliran
- Proverite internet konekciju (potrebna je za OSM tiles)
- Proverite konzolu za JavaScript greške

### Marker problemi
- Proverite da li su koordinate validne (brojevi)
- Proverite da li su custom ikone validne Base64 stringovi
- Proverite da li su granice imaju minimum 3 koordinate

### Performanse
- WebView može biti sporiji na starijim uređajima
- Razmislite o implementaciji tile caching-a za offline podršku
- Optimizujte broj markera ako je potrebno

## Buduća poboljšanja

1. **Tile caching** - implementirati offline podršku
2. **Custom tile provideri** - dodati opcije za različite mape
3. **Marker clustering** - grupisanje markera na velikim zoom nivoima
4. **Search funkcionalnost** - pretraga lokacija
5. **Routing** - prikaz rute između tačaka
6. **Heat maps** - vizualizacija koncentracije događaja

## Reference

- [Leaflet.js](https://leafletjs.com/) - JavaScript biblioteka za interaktivne mape
- [OpenStreetMap](https://www.openstreetmap.org/) - Besplatna mapa sveta
- [react-native-webview](https://github.com/react-native-webview/react-native-webview) - WebView komponenta za React Native
