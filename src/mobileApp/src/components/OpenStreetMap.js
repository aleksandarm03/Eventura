import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * Props za OpenStreetMap komponentu
 * @typedef {Object} OpenStreetMapProps
 * @property {Array} markers - Niz markera za prikaz na mapi
 * @property {Array} boundaries - Niz granica za prikaz na mapi
 * @property {number} centerLat - Latitude centra mape
 * @property {number} centerLng - Longitude centra mape
 * @property {Function} onMarkerPress - Callback funkcija za klik na marker
 * @property {Object} style - Dodatni stilovi za container
 */

const OpenStreetMap = ({ 
  markers = [], 
  boundaries = [], 
  centerLat = 44.7866, 
  centerLng = 20.4489,
  onMarkerPress,
  style,
}) => {

  const createMapHTML = () => {
    const markersHTML = markers.map((marker, index) => {
      const lat = marker.lat || marker.Lat || marker.latitude || 0;
      const lng = marker.lon || marker.Lon || marker.lng || marker.longitude || 0;
      const title = marker.naziv || marker.Naziv || marker.name || `Marker ${index + 1}`;
      const description = marker.opis || marker.Opis || marker.description || '';

      // Kreiraj custom ikonu ako postoji
      let customIconHtml = '';
      if (marker.customIcon) {
        customIconHtml = `
          var customIcon${index} = L.divIcon({
            html: '<img src="data:image/png;base64,${marker.customIcon}" style="width: 32px; height: 32px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.3);" />',
            className: 'custom-marker-icon',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          });
        `;
      }
      
      return `
        ${customIconHtml}
        var marker${index} = L.marker([${lat}, ${lng}]${marker.customIcon ? `, { icon: customIcon${index} }` : ''})
          .addTo(map)
          .bindPopup('<b>${title}</b><br>${description}');
        
        // Dodaj event listener za klik na marker
        marker${index}.on('click', function() {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'markerClick',
              marker: {
                index: ${index},
                lat: ${lat},
                lng: ${lng},
                title: '${title}',
                description: '${description}',
                type: '${marker.type || 'unknown'}'
              }
            }));
          }
        });
      `;
    }).join('\n');

    const boundariesHTML = boundaries.map((boundary, index) => {
      if (!boundary.coordinates || boundary.coordinates.length < 3) return '';
      
      const coords = boundary.coordinates.map(c => `[${c.latitude}, ${c.longitude}]`).join(',');
      return `
        var polygon${index} = L.polygon([${coords}], {
          color: '${boundary.color || '#ff0000'}',
          fillColor: '${boundary.color || '#ff0000'}',
          fillOpacity: 0.2,
          weight: 2
        }).addTo(map)
        .bindPopup('<b>${boundary.name || `Granica ${index + 1}`}</b>');
      `;
    }).join('\n');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Map</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          html, body { margin:0; padding:0; height:100%; }
          #map { width:100%; height:100%; }
          .custom-marker-icon { background: transparent; border: none; }
          .leaflet-popup-content { font-family: Arial, sans-serif; }
          .leaflet-popup-content b { color: #005D87; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([${centerLat}, ${centerLng}], 13);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
          }).addTo(map);

          ${markersHTML}
          ${boundariesHTML}

          // Automatski fit bounds ako ima markera ili granica
          var group = new L.featureGroup([]);
          ${markers.map((_, i) => `group.addLayer(marker${i});`).join('\n')}
          ${boundaries.map((_, i) => `group.addLayer(polygon${i});`).join('\n')}
          
          if(group.getLayers().length > 0) {
            try {
              var bounds = group.getBounds();
              if (bounds.isValid()) {
                map.fitBounds(bounds, {padding:[20,20]});
              }
            } catch (e) {
              console.log('Could not fit bounds:', e);
            }
          }
        </script>
      </body>
      </html>
    `;
  };

  return (
    <View style={[styles.container, style]}>
      <WebView
        originWhitelist={['*']}
        source={{ html: createMapHTML() }}
        style={{ flex: 1 }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'markerClick' && onMarkerPress) {
              onMarkerPress(data.marker, data.marker.index);
            }
          } catch (error) {
            console.error('Error parsing WebView message:', error);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default OpenStreetMap;
