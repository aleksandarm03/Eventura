import React, { useEffect, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Paper, Typography, Box } from '@mui/material';
import { useTranslation } from "react-i18next"

import styles from './styles/EventLocationMap.module.css';

// Dodajemo custom ikonice za boje
const customMarkerIcons = {
    red: new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    }),
    blue: new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    }),
    green: new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    }),
    orange: new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    }),
    yellow: new L.Icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-yellow.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    }),
};

const EventLocationMap = ({ locationData, height = '400px', showTitle = true }) => {
  const { t } = useTranslation()

  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Funkcija za normalizaciju boje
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

  // Funkcija za normalizaciju veličine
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

  // Funkcija za kreiranje custom ikonica
  const getCustomIcon = useCallback((marker) => {
    // Proveri da li marker ima custom ikonu
    const customIcon = marker.customIcon || marker.CustomIcon;
    const iconType = marker.iconType || marker.IconType;
    
    // Ako je custom ikona i iconType je 'custom', koristi custom ikonu
    if (iconType === 'custom' && customIcon) {
      const sizeConfig = {
        small: 0.7,
        medium: 1.0,
        large: 1.3
      };
      const size = normalizeSize(marker.velicina || marker.Velicina || 'medium');
      const scale = sizeConfig[size] || 1.0;
      
      return new L.Icon({
        iconUrl: `data:image/png;base64,${customIcon}`,
        iconSize: [30 * scale, 30 * scale],
        iconAnchor: [15 * scale, 15 * scale],
        popupAnchor: [0, -15 * scale],
      });
    }
    
    // Normalizuj podatke o markeru
    const color = normalizeColor(marker.boja || marker.Boja || 'red');
    const shape = marker.oblik || marker.Oblik || 'default';
    const size = normalizeSize(marker.velicina || marker.Velicina || 'medium');
    
    const sizeConfig = {
      small: 0.7,
      medium: 1.0,
      large: 1.3
    };
    const scale = sizeConfig[size] || 1.0;

    if (shape === 'default') {
      // Koristi predefinisane ikonice ako postoje
      if (customMarkerIcons[color]) {
        const icon = customMarkerIcons[color];
        return new L.Icon({
          iconUrl: icon.options.iconUrl,
          shadowUrl: icon.options.shadowUrl,
          iconSize: [icon.options.iconSize[0] * scale, icon.options.iconSize[1] * scale],
          iconAnchor: [icon.options.iconAnchor[0] * scale, icon.options.iconAnchor[1] * scale],
          popupAnchor: [icon.options.popupAnchor[0] * scale, icon.options.popupAnchor[1] * scale],
          shadowSize: [icon.options.shadowSize[0] * scale, icon.options.shadowSize[1] * scale],
        });
      }
      
      // Fallback na dinamičko kreiranje
      return new L.Icon({
        iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        iconSize: [25 * scale, 41 * scale],
        iconAnchor: [12 * scale, 41 * scale],
        popupAnchor: [1 * scale, -34 * scale],
        shadowSize: [41 * scale, 41 * scale],
      });
    }

    const svgTemplates = {
      circle: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="45" fill="${color}" stroke="#000" stroke-width="3"/>
      </svg>`,
      square: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="5" y="5" width="90" height="90" fill="${color}" stroke="#000" stroke-width="3"/>
      </svg>`,
      star: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 5L61.8 38.2H97.6L68.9 59.6L80.7 92.8L50 71.4L19.3 92.8L31.1 59.6L2.4 38.2H38.2L50 5Z" 
              fill="${color}" stroke="#000" stroke-width="3"/>
      </svg>`,
      triangle: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 5L95 90H5L50 5Z" fill="${color}" stroke="#000" stroke-width="3"/>
      </svg>`
    };

    const svg = svgTemplates[shape] || svgTemplates.circle;
    const svgUrl = `data:image/svg+xml;base64,${btoa(svg)}`;
    const baseSize = 30;

    return new L.Icon({
      iconUrl: svgUrl,
      iconSize: [baseSize * scale, baseSize * scale],
      iconAnchor: [baseSize * scale / 2, baseSize * scale / 2],
      popupAnchor: [0, -15 * scale],
    });
  }, []);

  if (!isClient) {
    return (
      <Paper elevation={2} className={styles['edit-map-container']}>
        <Box className={styles['map-header']}>
          <Typography variant="h6" className={styles['map-title']}>
            {t('edit-event.overview.event-location.map-section.map-loading')}
          </Typography>
        </Box>
      </Paper>
    );
  }

  // Normalizuj podatke o markerima - podržava i mala i velika slova
  const markers = locationData.markeri || locationData.Markeri || [];
  
  if (!locationData || !markers || markers.length === 0) {
    return (
      <Paper elevation={2} className={styles['edit-map-container']}>
        <Box className={styles['map-header']}>
          <Typography variant="h6" className={styles['map-title']}>
            {t('edit-event.overview.event-location.header')}
          </Typography>
        </Box>
        <Box className={styles['no-location-placeholder']}>
          <Typography variant="body2" color="text.secondary" align="center">
              {t('edit-event.overview.event-location.map-section.no-map')}
          </Typography>
        </Box>
      </Paper>
    );
  }

  // Normalizuj prvi marker - podržava i mala i velika slova
  const firstMarker = markers[0];
  const lat = firstMarker.lat || firstMarker.Lat;
  const lon = firstMarker.lon || firstMarker.Lon;
  const position = [lat, lon];

  // Funkcija za renderovanje granica
  const renderBoundaries = () => {
    if (!locationData.granice || locationData.granice.length === 0) {
      return null;
    }

    return locationData.granice.map((boundary, index) => {
      // Proveri da li je boundary objekat sa points nizom
      if (boundary && boundary.points && Array.isArray(boundary.points)) {
        const points = boundary.points.map(point => [point.lat, point.lng || point.lon]);
        
        return (
          <Polyline
            key={`boundary-${index}`}
            positions={points}
            color={boundary.color || '#ff0000'}
            weight={3}
            opacity={0.8}
            fillOpacity={0.1}
            fill={true}
          >
            <Popup>
              <div className={styles['boundary-popup']}>
                <h4>{boundary.name || `Granica ${index + 1}`}</h4>
                <p>Broj tačaka: {boundary.points.length}</p>
                {boundary.description && <p>{boundary.description}</p>}
              </div>
            </Popup>
          </Polyline>
        );
      }
      
      // Fallback za stari format granica (array of coordinates)
      if (Array.isArray(boundary)) {
        const points = boundary.map(point => [point.lat, point.lng || point.lon]);
        
        return (
          <Polyline
            key={`boundary-${index}`}
            positions={points}
            color="#ff0000"
            weight={3}
            opacity={0.8}
            fillOpacity={0.1}
            fill={true}
          >
            <Popup>
              <div className={styles['boundary-popup']}>
                <h4>Granica {index + 1}</h4>
                <p>Broj tačaka: {boundary.length}</p>
              </div>
            </Popup>
          </Polyline>
        );
      }
      
      return null;
    });
  };

  return (
    <Paper elevation={2} className={styles['edit-map-container']}>
      {showTitle && locationData.grad && (
        <Box className={styles['map-header']}>
          <Typography variant="h6" className={styles['map-title']}>
            {t('edit-event.overview.event-location.map-section.location')}: {locationData.grad}
          </Typography>
        </Box>
      )}
        <MapContainer
          center={position}
          zoom={15}
          className={styles['leaflet-container']}
          style={{ height: height, width: '100%', minWidth: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {/* Prikaz granica */}
          {renderBoundaries()}
                     {markers.map((marker, index) => {
             // Proveri da li je ovo glavni pin (prvi marker) ili custom marker
             const hasCustomIcon = !!(marker.customIcon || marker.CustomIcon);
             const isCustomType = marker.iconType === 'custom' || marker.IconType === 'custom';
             const isMainLocation = index === 0 && !hasCustomIcon && !isCustomType;
             
             // Normalizuj koordinate - podržava i mala i velika slova
             const markerLat = marker.lat || marker.Lat;
             const markerLon = marker.lon || marker.Lon;
             
             return (
               <Marker
                 key={index}
                 position={[markerLat, markerLon]}
                 icon={getCustomIcon(marker)}
               >
                                   <Popup>
                    <div className={styles['marker-popup']}>
                      {isMainLocation ? (
                        <>
                          <h3>{marker.naziv || marker.Naziv || 'Lokacija događaja'}</h3>
                          <p><strong>{t('edit-event.overview.event-location.map-section.city')}:</strong> {locationData.grad}</p>
                          <p><strong>{t('edit-event.overview.event-location.map-section.address')}:</strong> {locationData.mapa}</p>
                        </>
                      ) : (
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>
                          {marker.naziv || marker.Naziv}
                        </h3>
                      )}
                    </div>
                  </Popup>
               </Marker>
             );
           })}
        </MapContainer>
    </Paper>
  );
};

export default EventLocationMap; 