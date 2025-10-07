import React, { useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, Platform, TouchableOpacity, Modal, Image, ScrollView } from 'react-native';
import { WebView } from 'react-native-webview';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from "react-i18next";

/**
 * LeafletMap komponenta - implementirana na osnovu message (1).txt
 * Podržava emoji markere, zone, i različite tipove mapa
 */

const LeafletMap = ({ 
  center = { latitude: 44.0128, longitude: 20.9110 },
  pins = [],
  zones = [],
  mapType = 'standard', // 'standard' | 'satellite'
  onPinPress,
  style,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [legendModalVisible, setLegendModalVisible] = useState(false);

  const { t } = useTranslation();
  
  // Detektuj da li je Expo Go
  const isExpoGo = Constants.appOwnership === 'expo';

  // Helper funkcija za konvertovanje base64 u data URL
  const toDataUrl = (value) => {
    if (!value) return '';
    return typeof value === 'string' && value.startsWith('data:')
      ? value
      : `data:image/png;base64,${value}`;
  };

  // Helper funkcija za normalizaciju boje
  const normalizeColor = (color) => {
    if (!color) return 'red';
    
    // Ako je hex kod, konvertuj u naziv boje
    if (color.startsWith('#')) {
      const colorMap = {
        '#ff0000': 'red',
        '#0000ff': 'blue',
        '#00ff00': 'green',
        '#ffa500': 'orange',
        '#ffff00': 'yellow'
      };
      return colorMap[color.toLowerCase()] || 'red';
    }
    
    // Ako je string, vrati kao jeste
    return color;
  };

  // Helper funkcija za normalizaciju veličine
  const normalizeSize = (size) => {
    if (!size) return 'medium';
    
    // Ako je broj, konvertuj u string
    if (typeof size === 'number') {
      if (size <= 15) return 'small';
      if (size <= 25) return 'medium';
      return 'large';
    }
    
    // Ako je string, vrati kao jeste
    return size;
  };

  // Helper funkcija za konvertovanje koordinata
  const toLatLng = (point) => {
    if (Array.isArray(point) && point.length === 2) {
      return { latitude: Number(point[0]), longitude: Number(point[1]) };
    }
    return {
      latitude: Number(point?.latitude ?? point?.Latitude ?? 0),
      longitude: Number(point?.longitude ?? point?.Longitude ?? 0),
    };
  };

  // Kreiranje HTML-a za Leaflet mapu
  const buildLeafletHtml = (payload) => {
    const safeJson = JSON.stringify(payload).replace(/<\/(script)/gi, '<\\/$1'); // safety
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  .leaflet-container { background: #dfe5f3; }
  .emojiMarker { border: 0; background: transparent; }
  .emojiMarker .em { font-size: 22px; line-height: 22px; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
  const DATA = ${safeJson};
  const center = (DATA.center && isFinite(DATA.center.latitude) && isFinite(DATA.center.longitude))
    ? [Number(DATA.center.latitude), Number(DATA.center.longitude)]
    : [44.0128, 20.9110];

  const isSat = DATA.mapType === 'satellite';
  var map = L.map('map', { zoomControl: false });

  var osm  = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  });
  var esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri'
  });

  (isSat ? esri : osm).addTo(map);

  var bounds = L.latLngBounds([]);

  // Pins
  (DATA.pins || []).forEach(function(p){
    var icon;
    
    // Ako je custom ikona, koristi je
    if (p.customIcon && p.customIcon.length > 0) {
      icon = new L.Icon({
        iconUrl: p.customIcon.startsWith('data:') ? p.customIcon : 'data:image/png;base64,' + p.customIcon,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15],
      });
    } else if (p.oblik && p.oblik !== 'default') {
      // Kreiraj SVG ikonu za oblik
      const color = p.boja || '#ff0000';
      const size = p.velicina === 'small' ? 20 : p.velicina === 'large' ? 40 : 30;
      
      let svgContent = '';
      switch (p.oblik) {
        case 'circle':
          svgContent = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="45" fill="' + color + '" stroke="#000" stroke-width="3"/></svg>';
          break;
        case 'square':
          svgContent = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="90" height="90" fill="' + color + '" stroke="#000" stroke-width="3"/></svg>';
          break;
        case 'star':
          svgContent = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 5L61.8 38.2H97.6L68.9 59.6L80.7 92.8L50 71.4L19.3 92.8L31.1 59.6L2.4 38.2H38.2L50 5Z" fill="' + color + '" stroke="#000" stroke-width="3"/></svg>';
          break;
        case 'triangle':
          svgContent = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 5L95 90H5L50 5Z" fill="' + color + '" stroke="#000" stroke-width="3"/></svg>';
          break;
        default:
          svgContent = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="45" fill="' + color + '" stroke="#000" stroke-width="3"/></svg>';
      }
      
      const svgUrl = 'data:image/svg+xml;base64,' + btoa(svgContent);
      icon = new L.Icon({
        iconUrl: svgUrl,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -size / 2],
      });
    } else {
      // Koristi emoji ikonu
      icon = L.divIcon({
        className:'emojiMarker',
        html:'<div class="em">'+ (p.emoji || '📍') +'</div>',
        iconSize:[24,24],
        iconAnchor:[12,12]
      });
    }
    
    var lat = Number(p.lat), lng = Number(p.lng);
    if (!isFinite(lat) || !isFinite(lng)) return;
    var m = L.marker([lat, lng], { icon }).addTo(map);
    var title = p.title || p.tip || 'Pin';
    var desc  = p.desc  || '';
    if (title || desc) {
      m.bindPopup('<b>' + (title||'') + '</b>' + (desc ? '<br/>' + desc : ''));
    }
    
    // Dodaj event listener za klik na marker
    m.on('click', function() {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'pinClick',
          pin: {
            lat: lat,
            lng: lng,
            title: title,
            desc: desc,
            emoji: p.emoji || '📍'
          }
        }));
      }
    });
    
    bounds.extend([lat, lng]);
  });

  // Poligoni (zone)
  (DATA.zones || []).forEach(function(z){
    var coords = (z.coords || []).map(function(c){ return [Number(c[0]), Number(c[1])]; });
    if (!coords.length) return;
    var poly = L.polygon(coords, {
      color: z.stroke || '#2196f3',
      weight: 2,
      fillColor: z.fill || z.stroke || '#2196f3',
      fillOpacity: 0.25
    }).addTo(map);
    if (z.desc) poly.bindPopup(z.desc);
    try { bounds.extend(poly.getBounds()); } catch(e){}
  });

  // Centriraj mapu na glavni pin sa boljim zoom levelom
  if (bounds.isValid() && DATA.pins && DATA.pins.length > 0) {
    // Ako postoje pinovi, centriraj na prvi pin (glavni pin događaja)
    const firstPin = DATA.pins[0];
    map.setView([firstPin.lat, firstPin.lng], 16);
  } else if (bounds.isValid()) {
    // Ako postoje samo zone, koristi fitBounds ali sa manjim padding-om
    map.fitBounds(bounds, { padding: [10,10] });
  } else {
    // Fallback - centriraj na prosleđeni centar
    map.setView(center, 16);
  }

  L.control.zoom({ position: 'topright' }).addTo(map);
  
  // Pošalji poruku da je mapa učitana
  if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
    window.ReactNativeWebView.postMessage(JSON.stringify({
      type: 'mapLoaded',
      message: 'Mapa je uspešno učitana'
    }));
  }
  
})();

// Uklonjen timeout - mapa se učitava asinhrono

</script>
</body>
</html>`;
  };

  // Priprema podataka za mapu
  const centerLL = toLatLng(center);
  
  const pinsProcessed = (pins || []).map((pin) => {
    // Pokušaj različite načine da dobiješ koordinate
    let lat, lng;
    
    // Direktno iz pin objekta
    if (pin.lat !== undefined && pin.lng !== undefined) {
      lat = Number(pin.lat);
      lng = Number(pin.lng);
    } else if (pin.latitude !== undefined && pin.longitude !== undefined) {
      lat = Number(pin.latitude);
      lng = Number(pin.longitude);
    } else if (pin.lat !== undefined && pin.lon !== undefined) {
      lat = Number(pin.lat);
      lng = Number(pin.lon);
    } else {
      // Pokušaj sa Pozicija objektom
      const pos = toLatLng(pin.Pozicija || pin.pozicija || pin);
      lat = pos.latitude;
      lng = pos.longitude;
    }
    
    // Validacija koordinata
    if (!isFinite(lat) || !isFinite(lng) || lat === 0 || lng === 0) {
      return null;
    }
    
    const processedPin = { 
      lat: lat, 
      lng: lng, 
      emoji: pin.Emoji || pin.emoji || '📍',
      title: pin.Naziv || pin.naziv || pin.title || 'Pin',
      desc: pin.Opis || pin.opis || pin.description || '',
      tip: pin.Naziv || pin.naziv || pin.title || 'Pin',
      // Dodaj custom ikonice
      customIcon: pin.customIcon || pin.CustomIcon || '',
      iconType: pin.iconType || pin.IconType || 'default',
      boja: pin.boja || pin.Boja || 'red',
      velicina: pin.velicina || pin.Velicina || 'medium',
      oblik: pin.oblik || pin.Oblik || 'default'
    };
    
    return processedPin;
  }).filter(Boolean);

  const zonesProcessed = (zones || []).map((z) => {
    const coords = (z.Tacke || z.tacke || z.coordinates || []).map(toLatLng).map(c => [c.latitude, c.longitude]);
    if (!coords.length) return null;
    const stroke = z.Boja || z.boja || z.color || '#2196f3';
    const fill = stroke;
    const desc = z.Opis || z.opis || z.description || '';
    return { coords, stroke, fill, desc };
  }).filter(Boolean);

  const leafletHtml = buildLeafletHtml({
    center: centerLL,
    pins: pinsProcessed,
    zones: zonesProcessed,
    mapType,
  });

  return (
    <View style={[styles.container, style]}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#005D87" />
          <Text style={styles.loadingText}>{t('leaflet-map.map-loading')}</Text>
        </View>
      )}
      <WebView
        originWhitelist={['*']}
        style={{ flex: 1 }}
        source={{ html: leafletHtml }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        thirdPartyCookiesEnabled={false}
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        automaticallyAdjustContentInsets={false}
        scrollEnabled={true}
        // Expo Go specifične postavke
        {...(isExpoGo && {
          allowsBackForwardNavigationGestures: false,
          bounces: false,
          showsHorizontalScrollIndicator: false,
          showsVerticalScrollIndicator: false,
        })}
        onLoadStart={() => {
          setLoading(true);
          setError(null);
        }}
        onLoadEnd={() => {
          setLoading(false);
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          setError('Greška pri učitavanju mape');
          setLoading(false);
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          setError('HTTP greška pri učitavanju mape');
          setLoading(false);
        }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            
            if (data.type === 'pinClick' && onPinPress) {
              onPinPress(data.pin);
            } else if (data.type === 'mapLoaded') {
              setLoading(false);
              setError(null);
            } else if (data.type === 'mapError' || data.type === 'mapTimeout') {
              setError(data.error || 'Greška pri učitavanju mape');
              setLoading(false);
            }
          } catch (error) {
            console.error('Error parsing WebView message:', error);
          }
        }}
      />
      
      {/* Legend ikonica u donjem levom uglu */}
      <TouchableOpacity
        style={styles.legendButton}
        onPress={() => setLegendModalVisible(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="list" size={24} color="#005D87" />
      </TouchableOpacity>
      
      {/* Modal sa informacijama o pinovima */}
      <Modal
        visible={legendModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setLegendModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('leaflet-map.pins-on-map')}</Text>
              <TouchableOpacity
                onPress={() => setLegendModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#005D87" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Pinovi */}
              {pinsProcessed.length > 0 && (
                <View style={styles.legendSection}>
                  <Text style={styles.sectionTitle}>📍 {t('leaflet-map.locations')}</Text>
                  {pinsProcessed.map((pin, index) => {
                    
                    return (
                      <View key={index} style={styles.legendItem}>
                        <View style={styles.legendIcon}>
                          {pin.customIcon && pin.customIcon.length > 0 ? (
                            <View style={styles.customIconContainer}>
                              <Image 
                                source={{ uri: pin.customIcon.startsWith('data:') ? pin.customIcon : `data:image/png;base64,${pin.customIcon}` }}
                                style={styles.customIconImage}
                                resizeMode="contain"
                              />
                            </View>
                          ) : pin.oblik && pin.oblik !== 'default' ? (
                            <View style={styles.shapeIcon}>
                              <Text style={[styles.shapeText, { color: pin.boja || '#ff0000' }]}>
                                {pin.oblik === 'circle' ? '●' : 
                                 pin.oblik === 'square' ? '■' : 
                                 pin.oblik === 'star' ? '★' : 
                                 pin.oblik === 'triangle' ? '▲' : '●'}
                              </Text>
                            </View>
                          ) : (
                            <Text style={styles.legendEmoji}>{pin.emoji}</Text>
                          )}
                        </View>
                        <View style={styles.legendText}>
                          <Text style={styles.legendName}>{pin.title}</Text>
                          {pin.desc && (
                            <Text style={styles.legendDesc}>{pin.desc}</Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
              
              {/* Zone */}
              {zonesProcessed.length > 0 && (
                <View style={styles.legendSection}>
                  <Text style={styles.sectionTitle}>🚧 {t('leaflet-map.zones')}</Text>
                  {zonesProcessed.map((zone, index) => (
                    <View key={index} style={styles.legendItem}>
                      <View style={styles.legendIcon}>
                        <View style={[styles.zoneIcon, { backgroundColor: zone.stroke }]} />
                      </View>
                      <View style={styles.legendText}>
                        <Text style={styles.legendName}>{zone.desc || `Zona ${index + 1}`}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
              
              {pinsProcessed.length === 0 && zonesProcessed.length === 0 && (
                <Text style={styles.emptyText}>{t('leaflet-map.no-pins')}</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1,
    backgroundColor: '#dfe5f3'
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#005D87',
    fontWeight: '600',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#d32f2f',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  legendButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    zIndex: 1000,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    maxHeight: '85%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#005D87',
  },
  closeButton: {
    padding: 5,
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  legendSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#005D87',
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
  },
  legendIcon: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  legendEmoji: {
    fontSize: 24,
  },
  customIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  customIconText: {
    fontSize: 16,
  },
  customIconImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  shapeIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shapeText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  zoneIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#333',
  },
  legendText: {
    flex: 1,
  },
  legendName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  legendDesc: {
    fontSize: 14,
    color: '#666',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default LeafletMap;
