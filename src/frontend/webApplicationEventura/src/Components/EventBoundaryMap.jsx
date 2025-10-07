import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './styles/EventBoundaryMap.css';
import config from '../config';

// Custom ikona za markere
const createCustomIcon = (color = '#ff0000') => {
    return L.divIcon({
        html: `<div style="
            width: 12px; 
            height: 12px; 
            background-color: ${color}; 
            border: 2px solid white; 
            border-radius: 50%; 
            box-shadow: 0 0 4px rgba(0,0,0,0.5);
        "></div>`,
        className: 'custom-marker',
        iconSize: [12, 12],
        iconAnchor: [6, 6]
    });
};

const BoundaryDrawingLayer = ({ 
    onBoundaryCreated, 
    onBoundaryUpdated, 
    onBoundaryDeleted, 
    boundaries,
    selectedColor
}) => {
    const map = useMap();
    const [currentBoundary, setCurrentBoundary] = useState(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const markersRef = useRef([]);
    const polylinesRef = useRef([]);

    // Očisti sve markere i linije
    const clearMapElements = () => {
        markersRef.current.forEach(marker => map.removeLayer(marker));
        polylinesRef.current.forEach(polyline => map.removeLayer(polyline));
        markersRef.current = [];
        polylinesRef.current = [];
    };

    // Prikaži postojeće granice
    useEffect(() => {
        clearMapElements();
        
        boundaries.forEach(boundary => {
            // Dodaj markere
            boundary.points.forEach((point, index) => {
                const marker = L.marker([point.lat, point.lng], {
                    icon: createCustomIcon(boundary.color)
                }).addTo(map);
                
                marker._boundaryId = boundary.id;
                marker._pointIndex = index;
                markersRef.current.push(marker);
            });

            // Dodaj labelu sa nazivom iznad prve tačke
            if (boundary.points.length > 0 && boundary.name) {
                const labelIcon = L.divIcon({
                    html: `<div style='background: rgba(255,255,255,0.95); border: 1px solid #bbb; border-radius: 6px; padding: 2px 10px; font-size: 14px; color: #222; font-weight: 600; box-shadow: 0 2px 8px 0 rgba(0,0,0,0.08); white-space: nowrap;'>${boundary.name}</div>`
                });
                const labelMarker = L.marker([boundary.points[0].lat, boundary.points[0].lng], {
                    icon: labelIcon,
                    interactive: false
                }).addTo(map);
                markersRef.current.push(labelMarker);
            }

            // Dodaj liniju
            if (boundary.points.length > 1) {
                const polyline = L.polyline(boundary.points.map(p => [p.lat, p.lng]), {
                    color: boundary.color,
                    weight: 3,
                    opacity: 0.8
                }).addTo(map);
                
                polyline._boundaryId = boundary.id;
                polylinesRef.current.push(polyline);
            }
        });
    }, [boundaries, map]);

    // Event listener za klik na mapu
    useEffect(() => {
        const handleMapClick = (e) => {
            const { lat, lng } = e.latlng;
            
            if (!isDrawing) {
                // Započni novo crtanje
                const newBoundary = {
                    id: Date.now().toString(),
                    name: `Granica ${boundaries.length + 1}`,
                    color: selectedColor,
                    points: [{ lat, lng }]
                };
                
                setCurrentBoundary(newBoundary);
                setIsDrawing(true);
                
                // Dodaj prvi marker
                const marker = L.marker([lat, lng], {
                    icon: createCustomIcon(newBoundary.color)
                }).addTo(map);
                
                marker._boundaryId = newBoundary.id;
                marker._pointIndex = 0;
                markersRef.current.push(marker);
                
            } else {
                // Provera da li je klik blizu prve tačke
                const firstPoint = currentBoundary.points[0];
                const mapLatLngToContainerPoint = (lat, lng) => map.latLngToContainerPoint([lat, lng]);
                const firstPointScreen = mapLatLngToContainerPoint(firstPoint.lat, firstPoint.lng);
                const clickPointScreen = mapLatLngToContainerPoint(lat, lng);
                const distance = Math.sqrt(
                    Math.pow(firstPointScreen.x - clickPointScreen.x, 2) +
                    Math.pow(firstPointScreen.y - clickPointScreen.y, 2)
                );
                // Prag za "blizu" (u pikselima)
                const CLOSE_DISTANCE = 15;
                if (
                    currentBoundary.points.length >= 3 &&
                    distance < CLOSE_DISTANCE
                ) {
                    // Zatvori granicu (dodaj prvu tačku na kraj)
                    const closedPoints = [...currentBoundary.points, { ...firstPoint }];
                    const closedBoundary = { ...currentBoundary, points: closedPoints };
                    onBoundaryCreated(closedBoundary);
                    setCurrentBoundary(null);
                    setIsDrawing(false);
                    return;
                }
                // Dodaj tačku u trenutnu granicu
                const updatedBoundary = {
                    ...currentBoundary,
                    points: [...currentBoundary.points, { lat, lng }]
                };
                
                setCurrentBoundary(updatedBoundary);
                
                // Dodaj novi marker
                const marker = L.marker([lat, lng], {
                    icon: createCustomIcon(updatedBoundary.color)
                }).addTo(map);
                
                marker._boundaryId = updatedBoundary.id;
                marker._pointIndex = updatedBoundary.points.length - 1;
                markersRef.current.push(marker);
                
                // Ažuriraj ili dodaj liniju
                if (updatedBoundary.points.length > 1) {
                    // Ukloni staru liniju ako postoji
                    const existingPolyline = polylinesRef.current.find(p => p._boundaryId === updatedBoundary.id);
                    if (existingPolyline) {
                        map.removeLayer(existingPolyline);
                        polylinesRef.current = polylinesRef.current.filter(p => p._boundaryId !== updatedBoundary.id);
                    }
                    
                    // Dodaj novu liniju
                    const polyline = L.polyline(updatedBoundary.points.map(p => [p.lat, p.lng]), {
                        color: updatedBoundary.color,
                        weight: 3,
                        opacity: 0.8
                    }).addTo(map);
                    
                    polyline._boundaryId = updatedBoundary.id;
                    polylinesRef.current.push(polyline);
                }
            }
        };

        // Event listener za dvoklik - završi crtanje
        const handleMapDoubleClick = (e) => {
            if (isDrawing && currentBoundary && currentBoundary.points.length >= 2) {
                // Završi crtanje trenutne granice
                onBoundaryCreated(currentBoundary);
                
                // Resetuj stanje
                setCurrentBoundary(null);
                setIsDrawing(false);
            }
        };

        // Event listener za ESC - otkaži crtanje
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isDrawing) {
                // Ukloni sve markere trenutne granice
                markersRef.current
                    .filter(marker => marker._boundaryId === currentBoundary?.id)
                    .forEach(marker => map.removeLayer(marker));
                
                markersRef.current = markersRef.current.filter(marker => marker._boundaryId !== currentBoundary?.id);
                
                // Ukloni liniju trenutne granice
                const polyline = polylinesRef.current.find(p => p._boundaryId === currentBoundary?.id);
                if (polyline) {
                    map.removeLayer(polyline);
                    polylinesRef.current = polylinesRef.current.filter(p => p._boundaryId !== currentBoundary?.id);
                }
                
                // Resetuj stanje
                setCurrentBoundary(null);
                setIsDrawing(false);
            }
        };

        map.on('click', handleMapClick);
        map.on('dblclick', handleMapDoubleClick);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            map.off('click', handleMapClick);
            map.off('dblclick', handleMapDoubleClick);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [map, isDrawing, currentBoundary, boundaries.length, onBoundaryCreated]);

    return null;
};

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

function getCustomIcon(color = 'red') {
    return customMarkerIcons[color] || customMarkerIcons.red;
}

const EventBoundaryMap = ({ eventId }) => {
    const [boundaries, setBoundaries] = useState([]);
    const [saving, setSaving] = useState(false);
    const [selectedColor, setSelectedColor] = useState('#ff0000');
    const [editingId, setEditingId] = useState(null);
    const [editingName, setEditingName] = useState('');
    const [editingColor, setEditingColor] = useState('');
    const [pins, setPins] = useState([]);

    // Učitaj postojeće granice
    useEffect(() => {
        const loadBoundaries = async () => {
            try {
                const response = await fetch(`${config.API_BASE_URL}/event/${eventId}/boundaries`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setBoundaries(data);
                }
            } catch (error) {
                console.error('Greška pri učitavanju granica:', error);
            }
        };
        loadBoundaries();
    }, [eventId]);

    // Učitaj pinove (markere) iz eventa
    useEffect(() => {
        const loadPins = async () => {
            try {
                const response = await fetch(`${config.API_BASE_URL}/event/${eventId}`, {
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                    }
                });
                if (response.ok) {
                    const data = await response.json();
                    // Prva lokacija, svi markeri
                    const pins = (data.lokacije && data.lokacije[0]?.markeri) ? data.lokacije[0].markeri : [];
                    setPins(pins);
                }
            } catch (error) {
                setPins([]);
            }
        };
        loadPins();
    }, [eventId]);

    // Kreiraj novu granicu
    const handleBoundaryCreated = (boundary) => {
        setBoundaries(prev => [...prev, boundary]);
    };

    // Ažuriraj granicu
    const handleBoundaryUpdated = (updatedBoundary) => {
        setBoundaries(prev => 
            prev.map(b => b.id === updatedBoundary.id ? updatedBoundary : b)
        );
    };

    // Obriši granicu
    const handleBoundaryDeleted = (boundaryId) => {
        if (!window.confirm('Da li ste sigurni da želite da obrišete ovu granicu?')) return;
        setBoundaries(prev => prev.filter(b => b.id !== boundaryId));
    };

    // Promeni boju granice
    const handleColorChange = (boundaryId, color) => {
        setBoundaries(prev => 
            prev.map(b => b.id === boundaryId ? { ...b, color } : b)
        );
    };

    // Uredi naziv granice
    const handleEditName = (boundary) => {
        setEditingId(boundary.id);
        setEditingName(boundary.name);
        setEditingColor(boundary.color);
    };
    const handleSaveName = (boundary) => {
        setBoundaries(prev => prev.map(b => b.id === boundary.id ? { ...b, name: editingName, color: editingColor } : b));
        setEditingId(null);
        setEditingName('');
        setEditingColor('');
    };


    // Sačuvaj granice
    const handleSaveBoundaries = async () => {
        setSaving(true);
        try {
            const response = await fetch(`${config.API_BASE_URL}/event/${eventId}/boundaries`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(boundaries)
            });
            
            if (!response.ok) {
                throw new Error('Greška pri čuvanju granica');
            }
            
            alert('Granice su uspešno sačuvane!');
        } catch (error) {
            console.error('Greška pri čuvanju granica:', error);
            alert('Greška pri čuvanju granica: ' + error.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="event-boundary-map-container" style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: '100%', minHeight: '650px', background: 'linear-gradient(135deg, #b3c6ff 0%, #a8edea 100%)' }}>
            {/* Sidebar sa listom granica */}
            <div className="boundaries-sidebar" style={{
                width: '350px', minWidth: '250px', maxWidth: '400px', marginRight: '32px',
                background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px 0 rgba(0,0,0,0.08)',
                padding: '24px 18px',
                display: 'flex', flexDirection: 'column', alignItems: 'stretch',
            }}>
                <div className="boundary-map-controls">
                    <h3 style={{ margin: 0, marginBottom: 12, color: '#2d3a4a', fontWeight: 700 }}>Granice događaja</h3>
                    {/* Uputstva i kontrole */}
                    <div style={{ 
                        background: '#e8f4fd', 
                        padding: '12px', 
                        margin: '10px 0', 
                        borderRadius: '8px', 
                        border: '1px solid #b3d9ff',
                        fontSize: '14px',
                    }}>
                        <h4 style={{ margin: '0 0 8px 0', color: '#0066cc', fontSize: '15px' }}>
                            Kako crtati granice:
                        </h4>
                        <ul style={{ margin: '0', paddingLeft: '20px', color: '#333', lineHeight: 1.7 }}>
                            <li>Kliknite na mapu da dodate tačku</li>
                            <li>Kliknite ponovo da dodate još tačaka</li>
                            <li>Dvokliknite da završite granicu</li>
                            <li>Kliknite na prvu tačku da automatski zatvorite granicu</li>
                            <li>Pritisnite ESC da otkažete crtanje</li>
                        </ul>
                    </div>
                    <div style={{ 
                        background: '#f8f9fa', 
                        padding: '12px', 
                        margin: '10px 0', 
                        borderRadius: '8px', 
                        border: '1px solid #dee2e6',
                        fontSize: '14px',
                    }}>
                        <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '15px' }}>
                            Kontrole
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <label style={{ fontSize: '14px', color: '#666' }}>
                                Boja za nove granice:
                            </label>
                            <input
                                type="color"
                                value={selectedColor}
                                onChange={(e) => setSelectedColor(e.target.value)}
                                style={{ width: '40px', height: '32px', border: '2px solid #ccc', borderRadius: '4px', background: '#fff' }}
                            />
                        </div>
                    </div>
                </div>
                {/* Lista granica u sidebaru */}
                {boundaries.length > 0 && (
                    <div className="boundaries-list" style={{ marginTop: '18px' }}>
                        <h4 style={{ fontSize: '16px', color: '#2d3a4a', margin: '0 0 10px 0' }}>Nacrtane granice ({boundaries.length}):</h4>
                        {boundaries.map((boundary, index) => (
                            <div key={boundary.id} className="boundary-item" style={{ 
                                border: '1px solid #e0e0e0', 
                                padding: '10px 8px', 
                                margin: '10px 0', 
                                borderRadius: '8px',
                                background: '#f9f9f9',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                boxShadow: '0 1px 4px 0 rgba(0,0,0,0.03)'
                            }}>
                                {/* Naziv granice sa uređivanjem */}
                                {editingId === boundary.id ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '10px', flex: 1, width: '100%' }}>
                                        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px', width: '100%' }}>
                                            <label style={{ fontSize: '14px', color: '#333', minWidth: 40 }}>Naziv:</label>
                                            <input
                                                type="text"
                                                value={editingName}
                                                onChange={e => setEditingName(e.target.value)}
                                                style={{ fontWeight: 'bold', fontSize: '15px', padding: '4px 8px', borderRadius: '4px', border: '1px solid #bbb', minWidth: '80px', flex: 1 }}
                                            />
                                            <label style={{ fontSize: '14px', color: '#333', minWidth: 36, marginLeft: 8 }}>Boja:</label>
                                            <input
                                                type="color"
                                                value={editingColor}
                                                onChange={e => setEditingColor(e.target.value)}
                                                style={{ width: '32px', height: '28px', border: '1px solid #bbb', borderRadius: '4px', background: '#fff' }}
                                            />
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#888', marginLeft: '2px' }}>Broj tačaka: {boundary.points.length}</div>
                                        <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: '12px', marginTop: '2px' }}>
                                            <button onClick={() => handleSaveName(boundary)} style={{ padding: '6px 22px', borderRadius: '4px', border: 'none', background: '#28a745', color: '#fff', fontWeight: 500, cursor: 'pointer', fontSize: '15px' }}>Sačuvaj</button>
                                            <button onClick={() => setEditingId(null)} style={{ padding: '6px 22px', borderRadius: '4px', border: 'none', background: '#e0e0e0', color: '#333', fontWeight: 500, cursor: 'pointer', fontSize: '15px' }}>Otkaži</button>
                                            <button 
                                                onClick={() => handleBoundaryDeleted(boundary.id)}
                                                style={{ 
                                                    background: '#dc3545', 
                                                    color: 'white', 
                                                    border: 'none', 
                                                    padding: '6px 18px', 
                                                    borderRadius: '4px',
                                                    cursor: 'pointer',
                                                    fontWeight: 500,
                                                    fontSize: '15px',
                                                }}
                                            >
                                                Obriši
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <span style={{ fontWeight: 'bold', fontSize: '15px', minWidth: '80px', display: 'inline-block' }}>{boundary.name}</span>
                                        <button onClick={() => handleEditName(boundary)} style={{ marginLeft: '5px', padding: '4px 12px', borderRadius: '4px', border: 'none', background: '#007bff', color: '#fff', fontWeight: 500, cursor: 'pointer' }}>Uredi</button>
                                        <span style={{ fontSize: '12px', color: '#666', marginLeft: 'auto', marginRight: '8px' }}>
                                            Tačke: {boundary.points.length}
                                        </span>
                                        <input
                                            type="color"
                                            value={boundary.color}
                                            onChange={(e) => handleColorChange(boundary.id, e.target.value)}
                                            title="Promeni boju"
                                            style={{ width: '28px', height: '28px', border: '1px solid #bbb', borderRadius: '4px', background: '#fff' }}
                                        />
                                        <button 
                                            onClick={() => handleBoundaryDeleted(boundary.id)}
                                            style={{ 
                                                background: '#dc3545', 
                                                color: 'white', 
                                                border: 'none', 
                                                padding: '6px 14px', 
                                                borderRadius: '4px',
                                                cursor: 'pointer',
                                                fontWeight: 500
                                            }}
                                        >
                                            Obriši
                                        </button>
                                    </>
                                )}
                            </div>
                        ))}
                        {/* Dugme za čuvanje */}
                        <button 
                            onClick={handleSaveBoundaries} 
                            disabled={saving}
                            className="save-button"
                            style={{
                                background: '#28a745',
                                color: 'white',
                                border: 'none',
                                padding: '12px 0',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                width: '100%',
                                marginTop: '18px',
                                fontWeight: 600,
                                fontSize: '16px',
                                boxShadow: '0 2px 8px 0 rgba(40,167,69,0.08)'
                            }}
                        >
                            {saving ? 'Čuvanje...' : `Sačuvaj ${boundaries.length} granicu/granice`}
                        </button>
                    </div>
                )}
            </div>
            {/* Mapa desno */}
            <div className="boundary-map" style={{ flex: 1, minWidth: 0, background: '#fff', borderRadius: '16px', boxShadow: '0 4px 24px 0 rgba(0,0,0,0.08)', overflow: 'hidden' }}>
                <MapContainer
                    center={[44.7866, 20.4489]}
                    zoom={16}
                    style={{ height: '600px', width: '100%' }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    {/* Prikaz granica i labela - BoundaryDrawingLayer */}
                    <BoundaryDrawingLayer
                        onBoundaryCreated={handleBoundaryCreated}
                        onBoundaryUpdated={handleBoundaryUpdated}
                        onBoundaryDeleted={handleBoundaryDeleted}
                        boundaries={boundaries}
                        selectedColor={selectedColor}
                    />
                    {/* Prikaz pinova (markera) */}
                    {pins.map((pin, idx) => (
                        (typeof pin.lat === 'number' && (typeof pin.lng === 'number' || typeof pin.lon === 'number')) && (
                            <Marker
                                key={idx}
                                position={[pin.lat, pin.lng !== undefined ? pin.lng : pin.lon]}
                                icon={getCustomIcon(pin.boja || 'red')}
                            >
                                <Popup>
                                    <div style={{ fontWeight: 600, fontSize: 15, color: '#222' }}>{pin.naziv || `Pin ${idx + 1}`}</div>
                                    {pin.opis && <div style={{ fontSize: 13, color: '#555' }}>{pin.opis}</div>}
                                </Popup>
                            </Marker>
                        )
                    ))}
                </MapContainer>
            </div>
        </div>
    );
};

export default EventBoundaryMap;
