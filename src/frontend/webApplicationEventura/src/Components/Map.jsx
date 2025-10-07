import React, { useState, useCallback, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvent, Polyline, Polygon, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from "react-i18next";
import { Box, Button, Chip, Paper, Typography, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Save as SaveIcon, Timeline as TimelineIcon, Delete as DeleteIcon } from '@mui/icons-material';
import './styles/Map.css';
import Legend from '../Components/Legned';
import { authService } from '../services/authService';
import config from '../config.js';

// Rešenje za deprecated warning
delete L.Browser.moz;

// Inicijalizacija default ikona za Leaflet marker
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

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

const MapClickHandler = ({ onClick, onDoubleClick, onRightClick }) => {
    useMapEvent('click', onClick);
    useMapEvent('dblclick', onDoubleClick);
    useMapEvent('contextmenu', onRightClick);
    return null;
};

const Map = ({ 
  initialPosition = [44.8178, 20.4569], 
  initialZoom = 16, 
  eventResources = [], 
  locationMarkers = [], 
  onMapClick, 
  pendingPinId, 
  eventId, 
  locationIndex = 0, 
  onMarkersSaved,
  currentLine = [],
  drawnLines = [],
  isDrawing = false,
  onDeleteLine,
  onDeleteMarker,
  showSnackbar
}) => {
    const { t } = useTranslation();
    
    const toDataUrl = (value) => {
        if (!value) return '';
        return typeof value === 'string' && value.startsWith('data:')
            ? value
            : `data:image/png;base64,${value}`;
    };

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

    // Odredi inicijalnu poziciju na osnovu markera
    const getInitialPosition = () => {
        // Ako postoje markeri iz lokacije, koristi poziciju prvog markera
        if (locationMarkers && locationMarkers.length > 0) {
            const firstMarker = locationMarkers[0];
            if (firstMarker.lat && firstMarker.lon) {
                return [firstMarker.lat, firstMarker.lon];
            }
        }
        // Ako postoje resursi sa koordinatama, koristi prvi
        if (eventResources && eventResources.length > 0) {
            const firstResource = eventResources[0];
            if (firstResource.lat && firstResource.lon) {
                return [firstResource.lat, firstResource.lon];
            }
            if (firstResource.latitude && firstResource.longitude) {
                return [firstResource.latitude, firstResource.longitude];
            }
        }
        // Inače koristi default poziciju
        return initialPosition;
    };

    const mapCenter = getInitialPosition();

    const colorOptions = [
        { value: 'red', label: t('map.controls.Boja.options.opt1') },
        { value: 'blue', label: t('map.controls.Boja.options.opt2') },
        { value: 'green', label: t('map.controls.Boja.options.opt3') },
        { value: 'orange', label: t('map.controls.Boja.options.opt4') },
        { value: 'yellow', label: t('map.controls.Boja.options.opt5') },
    ];
    const sizeOptions = [
        { value: 'small', label: t('map.controls.Veličina.options.opt1'), scale: 0.7 },
        { value: 'medium', label: t('map.controls.Veličina.options.opt2'), scale: 1.0 },
        { value: 'large', label: t('map.controls.Veličina.options.opt3'), scale: 1.3 },
    ];
    const shapeOptions = [
        { value: 'default', label: t('map.controls.Oblik.options.opt1') },
        { value: 'circle', label: t('map.controls.Oblik.options.opt2') },
        { value: 'square', label: t('map.controls.Oblik.options.opt3') },
        { value: 'star', label: t('map.controls.Oblik.options.opt4') },
        { value: 'triangle', label: t('map.controls.Oblik.options.opt5') },
    ];

    // Kombinuj markere iz resursa i iz baze (lokacije)
    const allMarkers = [
        ...(eventResources || []).map((res, idx) => ({
            position: [res.lat || res.latitude, res.lon || res.lng || res.longitude],
            color: res.boja || 'red',
            shape: res.oblik || 'default',
            size: res.velicina || 'medium',
            text: res.naziv || res.name || `Resurs ${idx + 1}`,
            id: res.id || `res-${idx}`,
            customIcon: res.customIcon || '',
            iconType: res.iconType || 'default'
        })),
        ...(locationMarkers || []).map((m, idx) => ({
            position: [m.lat || m.Lat, m.lon || m.Lon],
            color: normalizeColor(m.boja || m.Boja || 'red'),
            shape: m.oblik || m.Oblik || 'default',
            size: normalizeSize(m.velicina || m.Velicina || 'medium'),
            text: m.naziv || m.Naziv || `Marker ${idx + 1}`,
            id: `db-${idx}`,
            customIcon: m.customIcon || m.CustomIcon || '',
            iconType: m.iconType || m.IconType || 'default'
        }))
    ];
    const [hiddenMarkerIds, setHiddenMarkerIds] = useState([]);
    const [editMarkerId, setEditMarkerId] = useState(null);
    const [editMarkerData, setEditMarkerData] = useState({ naziv: '', boja: '', velicina: '', oblik: '' });
    const [boundaries, setBoundaries] = useState([]);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [boundaryToDelete, setBoundaryToDelete] = useState(null);

    // Učitaj granice (boundaries) iz API-ja
    useEffect(() => {
        if (!eventId) return;
        const fetchBoundaries = async () => {
            try {
                const response = await apiFetch(`${config.API_BASE_URL}/event/${eventId}/boundaries`);
                if (response && Array.isArray(response)) {
                    setBoundaries(response);
                }
            } catch (e) {
                setBoundaries([]);
            }
        };
        fetchBoundaries();
    }, [eventId]);

    // Handler za otvaranje forme za izmenu
    const handleEditMarker = (marker) => {
        setEditMarkerId(marker.id);
        setEditMarkerData({
            naziv: marker.text,
            boja: marker.color,
            velicina: marker.size,
            oblik: marker.shape
        });
    };

    // Handler za čuvanje izmena markera
    const handleSaveMarkerEdit = (marker) => {
        // Prvo učitaj aktuelne markere iz baze
        fetch(`${config.API_BASE_URL}/event/${eventId}`)
            .then(res => res.json())
            .then(data => {
                const lokacije = data.lokacije || [];
                if (lokacije.length > locationIndex) {
                    const noviMarkeri = (lokacije[locationIndex].markeri || []).map(m => {
                        if (
                            m.lat === marker.position[0] &&
                            m.lon === marker.position[1] &&
                            m.naziv === marker.text &&
                            m.boja === marker.color &&
                            m.velicina === marker.size &&
                            m.oblik === marker.shape
                        ) {
                            return {
                                ...m,
                                naziv: editMarkerData.naziv,
                                boja: editMarkerData.boja,
                                velicina: editMarkerData.velicina,
                                oblik: editMarkerData.oblik
                            };
                        }
                        return m;
                    });
                    // PATCH sa novom listom
                    fetch(`${config.API_BASE_URL}/event/${eventId}/location/${locationIndex}/markers`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(noviMarkeri)
                    }).then(() => {
                        setEditMarkerId(null);
                        if (typeof onMarkersSaved === 'function') onMarkersSaved();
                    });
                }
            });
    };

    const handleMapClick = useCallback((e) => {
        console.log('Map component click:', e.latlng); // Debug log
        if (pendingPinId && onMapClick) {
            const { lat, lng } = e.latlng;
            onMapClick(lat, lng);
        } else if (onMapClick) {
            // Prosledi klik i za crtanje
            const { lat, lng } = e.latlng;
            onMapClick(lat, lng);
        }
    }, [pendingPinId, onMapClick]);

    const handleMapDoubleClick = useCallback((e) => {
        console.log('Map component double click:', e.latlng); // Debug log
        if (isDrawing && onMapClick) {
            // Završi crtanje na dvoklik
            onMapClick(null, null, true); // Treći parametar označava da je dvoklik
        }
    }, [isDrawing, onMapClick]);

    // Handler za desni klik na mapu
    const handleMapRightClick = useCallback((e) => {
        const { lat, lng } = e.latlng;
        console.log('Right click:', { lat, lng, isDrawing }); // Debug log
        
        if (isDrawing && onMapClick) {
            // Desni klik za undo tokom crtanja
            onMapClick(lat, lng, false, null, true); // Peti parametar označava desni klik
        }
    }, [isDrawing, onMapClick]);

    const getCustomIcon = useCallback((color, shape, size, customIcon, iconType) => {
        const normalizedColor = normalizeColor(color);
        const normalizedSize = normalizeSize(size);
        const sizeConfig = sizeOptions.find(opt => opt.value === normalizedSize) || sizeOptions[1];
        const scale = sizeConfig.scale;

        // Ako je custom ikona, koristi je
        if (iconType === 'custom' && customIcon) {
            return new L.Icon({
                iconUrl: toDataUrl(customIcon),
                iconSize: [30 * scale, 30 * scale],
                iconAnchor: [15 * scale, 15 * scale],
                popupAnchor: [0, -15 * scale],
            });
        }

        if (shape === 'default') {
            // Koristi predefinisane ikonice ako postoje
            if (customMarkerIcons[normalizedColor]) {
                const icon = customMarkerIcons[normalizedColor];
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
                iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${normalizedColor}.png`,
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                iconSize: [25 * scale, 41 * scale],
                iconAnchor: [12 * scale, 41 * scale],
                popupAnchor: [1 * scale, -34 * scale],
                shadowSize: [41 * scale, 41 * scale],
            });
        }

        const svgTemplates = {
            circle: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <circle cx="50" cy="50" r="45" fill="${normalizedColor}" stroke="#000" stroke-width="3"/>
              </svg>`,
            square: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <rect x="5" y="5" width="90" height="90" fill="${normalizedColor}" stroke="#000" stroke-width="3"/>
              </svg>`,
            star: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 5L61.8 38.2H97.6L68.9 59.6L80.7 92.8L50 71.4L19.3 92.8L31.1 59.6L2.4 38.2H38.2L50 5Z" 
                      fill="${normalizedColor}" stroke="#000" stroke-width="3"/>
              </svg>`,
            triangle: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 5L95 90H5L50 5Z" fill="${normalizedColor}" stroke="#000" stroke-width="3"/>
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

    const handleSaveMap = async () => {
        // Pripremi markere u formatu koji backend očekuje
        const markersToSave = allMarkers
            .filter(marker => {
                const [lat, lon] = marker.position || [];
                return typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon);
            })
            .map(marker => ({
                Lat: marker.position[0],
                Lon: marker.position[1],
                Naziv: marker.text,
                Boja: marker.color,
                Velicina: marker.size,
                Oblik: marker.shape,
                CustomIcon: marker.customIcon || '',
                IconType: marker.iconType || 'default'
            }));
        console.log("Šaljem markere:", markersToSave);
        try {
            const response = await fetch(`${config.API_BASE_URL}/event/${eventId}/location/${locationIndex}/markers`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(markersToSave)
            });

            if (response.ok) {
                if (showSnackbar) {
                    showSnackbar(t('editMap.markers_saved_success'), 'success');
                }
                if (typeof onMarkersSaved === 'function') onMarkersSaved();
            } else {
                if (showSnackbar) {
                    showSnackbar(t('editMap.markers_save_error'), 'error');
                }
            }
        } catch (error) {
            if (showSnackbar) {
                showSnackbar(t('editMap.markers_save_error'), 'error');
            }
        }
    };

    // Handler za uklanjanje markera iz baze i prikaza
    const handleRemoveMarker = (markerToRemove) => {
        // Ako imamo onDeleteMarker prop, koristi ga (nova logika)
        if (typeof onDeleteMarker === 'function') {
            // Konvertuj markerToRemove u format koji očekuje EditMap
            const markerData = {
                lat: markerToRemove.position[0],
                lon: markerToRemove.position[1],
                naziv: markerToRemove.text,
                boja: markerToRemove.color
            };
            onDeleteMarker(markerData);
            return;
        }

        // Stara logika (fallback)
        if (typeof onMarkersSaved === 'function') {
            // Prvo ažuriraj markere u parent komponenti (EditMap)
            fetch(`${config.API_BASE_URL}/event/${eventId}`)
                .then(res => res.json())
                .then(data => {
                    // Pronađi i ažuriraj markere
                    const lokacije = data.lokacije || [];
                    if (lokacije.length > locationIndex) {
                        const noviMarkeri = (lokacije[locationIndex].markeri || []).filter(m => {
                            // Poredi po lat/lon/naziv/boja/velicina/oblik
                            return !(
                                m.lat === markerToRemove.position[0] &&
                                m.lon === markerToRemove.position[1] &&
                                m.naziv === markerToRemove.text &&
                                m.boja === markerToRemove.color &&
                                m.velicina === markerToRemove.size &&
                                m.oblik === markerToRemove.shape
                            );
                        });
                        // PATCH sa novom listom
                        fetch(`${config.API_BASE_URL}/event/${eventId}/location/${locationIndex}/markers`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(noviMarkeri)
                        }).then(() => onMarkersSaved());
                    }
                });
        }
    };

    // Funkcija za brisanje granice
    const handleDeleteBoundary = (boundary) => {
        setBoundaryToDelete(boundary);
        setDeleteDialogOpen(true);
    };

    // Potvrda brisanja
    const confirmDelete = () => {
        if (boundaryToDelete) {
            setBoundaries(prev => prev.filter(b => b.id !== boundaryToDelete.id));
            // Ovde možete dodati API poziv za brisanje granice
            console.log(`Brisanje granice: ${boundaryToDelete.name || boundaryToDelete.id}`);
        }
        setDeleteDialogOpen(false);
        setBoundaryToDelete(null);
    };

    // Otkazivanje brisanja
    const cancelDelete = () => {
        setDeleteDialogOpen(false);
        setBoundaryToDelete(null);
    };

    // Funkcija za brisanje nacrtane granice
    const handleDeleteDrawnLine = (line) => {
        if (onDeleteLine) {
            onDeleteLine(line);
        } else {
            // Fallback ako nema prosleđene funkcije
            if (window.confirm('Da li ste sigurni da želite da obrišete ovu granicu?')) {
                console.log('Brisanje nacrtane granice:', line);
            }
        }
    };

    return (
        <div className="map-container" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
                <Paper 
                    elevation={2} 
                    sx={{ 
                        mb: 2, 
                        p: 2, 
                        borderRadius: 2,
                        background: 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(10px)',
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Button
                            variant="contained"
                            startIcon={<SaveIcon />}
                        onClick={handleSaveMap}
                            sx={{
                                background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
                                '&:hover': {
                                    background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
                                },
                                fontWeight: 600,
                                px: 3,
                                py: 1
                            }}
                    >
{t('editMap.save_markers')}
                        </Button>
                        
                        <Button
                            variant="contained"
                            startIcon={<TimelineIcon />}
                        onClick={() => {
                            if (drawnLines.length > 0) {
                                    // Pozovi callback za čuvanje granica
                                if (onMapClick) {
                                    onMapClick(null, null, false, 'save-lines');
                                }
                            }
                        }}
                            disabled={drawnLines.length === 0}
                            sx={{
                                background: 'linear-gradient(45deg, #10b981 0%, #059669 100%)',
                                '&:hover': {
                                    background: 'linear-gradient(45deg, #059669 0%, #047857 100%)'
                                },
                                '&:disabled': {
                                    background: '#e5e7eb',
                                    color: '#9ca3af'
                                },
                                fontWeight: 600,
                                px: 3,
                                py: 1
                            }}
                        >
{t('editMap.save_boundaries')}
                        </Button>
                        
                        <Chip 
                            label={`${drawnLines.length} ${t('editMap.boundaries_count_chip')}`}
                            variant="outlined"
                            sx={{ 
                                fontWeight: 600,
                                color: 'white !important',
                                borderColor: 'white !important',
                                backgroundColor: 'transparent !important',
                                '& .MuiChip-label': {
                                    color: 'white !important'
                                },
                                '& .MuiChip-outlined': {
                                    borderColor: 'white !important'
                                }
                            }}
                        />
                    </Box>
                </Paper>
                
                <div className="map-wrapper" style={{ height: 600, minHeight: 400, position: 'relative' }}>
                    <MapContainer
                        center={mapCenter}
                        zoom={initialZoom}
                        className="leaflet-container"
                        style={{ height: '100%' }}
                    >
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                        <MapClickHandler 
                            onClick={handleMapClick} 
                            onDoubleClick={handleMapDoubleClick} 
                            onRightClick={handleMapRightClick} 
                        />
                        
                        {/* Prikaz granica (boundaries) */}
                        {boundaries && boundaries.map((boundary, idx) => (
                            boundary.points && boundary.points.length > 1 && (
                                <Polygon
                                    key={boundary.id || idx}
                                    positions={boundary.points.map(p => [p.lat, p.lng])}
                                    pathOptions={{ color: boundary.color || '#ff0000', weight: 3, fillOpacity: 0.1 }}
                                    eventHandlers={{
                                        click: () => handleDeleteBoundary(boundary)
                                    }}
                                >
                                    <Popup>
                                        <div style={{ fontWeight: 600, fontSize: 15, color: '#222' }}>
                                            {boundary.name || `Granica ${idx + 1}`}
                                            <Button
                                                variant="outlined"
                                                color="error"
                                                size="small"
                                                startIcon={<DeleteIcon />}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteBoundary(boundary);
                                                }}
                                                sx={{ mt: 1 }}
                                            >
                                                {t('map.delete_boundary')}
                                            </Button>
                                        </div>
                                    </Popup>
                                </Polygon>
                            )
                        ))}
                        
                        {/* Prikaz nacrtanih granica */}
                        {drawnLines.map((line) => (
                            <Polyline
                                key={line.id}
                                positions={line.points.map(p => [p.lat, p.lng])}
                                color={line.color}
                                weight={line.weight}
                                opacity={0.8}
                                eventHandlers={{
                                    click: () => handleDeleteDrawnLine(line)
                                }}
                            >
                                <Popup>
                                    <div style={{ fontWeight: 600, fontSize: 15, color: '#222' }}>
                                        Nacrtana granica
                                        <Button
                                            variant="outlined"
                                            color="error"
                                            size="small"
                                            startIcon={<DeleteIcon />}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteDrawnLine(line);
                                            }}
                                            sx={{ mt: 1 }}
                                        >
                                            {t('map.delete_boundary')}
                                        </Button>
                                    </div>
                                </Popup>
                            </Polyline>
                        ))}
                        
                        {/* Prikaz trenutne granice koja se crta */}
                        {isDrawing && currentLine.length > 1 && (
                            <Polyline
                                positions={currentLine.map(p => [p.lat, p.lng])}
                                color="#ff4444"
                                weight={4}
                                opacity={0.6}
                                dashArray="5, 5"
                            />
                        )}
                        
                        {/* Prikaz tačaka trenutne linije */}
                        {isDrawing && currentLine.map((point, index) => (
                            <CircleMarker
                                key={`current-point-${index}`}
                                center={[point.lat, point.lng]}
                                radius={index === currentLine.length - 1 ? 8 : 6} // Poslednja tačka je veća
                                color={index === currentLine.length - 1 ? "#ff0000" : "#ff4444"}
                                fillColor={index === currentLine.length - 1 ? "#ff0000" : "#ff6666"}
                                fillOpacity={index === currentLine.length - 1 ? 0.9 : 0.7}
                                weight={2}
                            >
                                <Popup>
                                    <div style={{ textAlign: 'center' }}>
                                        <strong>
                                            {index === 0 ? t('map.start_point') : 
                                             index === currentLine.length - 1 ? t('map.current_point') : 
                                             t('map.point_number', { number: index + 1 })}
                                        </strong>
                                        <br />
                                        <small>
                                            Lat: {point.lat.toFixed(6)}<br />
                                            Lng: {point.lng.toFixed(6)}
                                        </small>
                                        {index === currentLine.length - 1 && (
                                            <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                                                {t('map.right_click_undo')}
                                            </div>
                                        )}
                                    </div>
                                </Popup>
                            </CircleMarker>
                        ))}
                        
                        {allMarkers.filter(marker => {
                            // Prikazujemo samo markere koji nisu sakriveni i imaju validne koordinate
                            const [lat, lon] = marker.position || [];
                            const validCoords = typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon);
                            return !hiddenMarkerIds.includes(marker.id) && validCoords;
                        }).map(marker => (
                            <Marker
                                key={marker.id}
                                position={marker.position}
                                icon={getCustomIcon(marker.color, marker.shape, marker.size, marker.customIcon, marker.iconType)}
                            >
                                <Popup>
                                    <div className="popup-content">
                                        <div style={{ fontWeight: 700, fontSize: 16, color: '#22223b', marginBottom: 4 }}>{marker.text}</div>
                                        {marker.opis && (
                                            <div style={{ fontSize: 14, color: '#4a5568', marginBottom: 4 }}>{marker.opis}</div>
                                        )}
                                        <button
                                            className="popup-button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveMarker(marker);
                                            }}
                                        >
                                            Ukloni
                                        </button>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                    
                    {/* Legenda u donji desni ugao */}
                    <Box sx={{ position: 'absolute', bottom: 20, right: 20, zIndex: 800 }}>
                        <Legend markers={allMarkers.filter(marker => {
                            const [lat, lon] = marker.position || [];
                            const validCoords = typeof lat === 'number' && typeof lon === 'number' && !isNaN(lat) && !isNaN(lon);
                            return !hiddenMarkerIds.includes(marker.id) && validCoords;
                        })} />
                    </Box>
                </div>
            </div>

            {/* Dialog za potvrdu brisanja */}
            <Dialog
                open={deleteDialogOpen}
                onClose={cancelDelete}
                aria-labelledby="delete-boundary-dialog-title"
                aria-describedby="delete-boundary-dialog-description"
            >
                <DialogTitle id="delete-boundary-dialog-title">
                    Potvrda brisanja granice
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Da li ste sigurni da želite da obrišete granicu "{boundaryToDelete?.name || 'Granica'}"?
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Ova akcija se ne može poništiti.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={cancelDelete} color="primary">
                        Otkaži
                    </Button>
                    <Button onClick={confirmDelete} color="error" variant="contained">
                        {t('common.delete')}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
};

export default Map;
