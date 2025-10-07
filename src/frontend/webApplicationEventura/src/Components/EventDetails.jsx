import React, { useState, useEffect, useRef } from 'react';
import { TextField, Autocomplete, CircularProgress, Typography, Box, FormControlLabel, Checkbox, Snackbar, Alert, Tooltip, IconButton } from '@mui/material';
import { DatePicker, LocalizationProvider, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { srLatn } from 'date-fns/locale';
import { useTranslation } from "react-i18next"
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './styles/EventDetails.css';
import { useMapEvent } from 'react-leaflet';
import ErrorOutline from '@mui/icons-material/ErrorOutline';

const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

function MapAutoCenter({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lon) {
      map.setView([lat, lon], 12);
    }
  }, [lat, lon, map]);
  return null;
}

function MapClickMarker({ setMarkerPos, onChange, setAddressInput }) {
  useMapEvent('dblclick', (e) => {
    setMarkerPos({ lat: e.latlng.lat, lon: e.latlng.lng });
    // Reverse geocoding
    fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${e.latlng.lng},${e.latlng.lat}.json?language=sr-Latn&access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A&limit=1`)
      .then(res => res.json())
      .then(data => {
        if (data.features && data.features.length > 0) {
          const place = data.features[0];
          const address = place.place_name;
          setAddressInput(address);
          onChange('adresa', address);
          onChange('marker', { lat: e.latlng.lat, lon: e.latlng.lng });
        }
      });
  });
  return null;
}

export default function EventDetails({ form, onChange, errors, noTickets, onNoTicketsChange }) {
  const { t } = useTranslation()
  const [addressOptions, setAddressOptions] = useState([]);
  const [addressInput, setAddressInput] = useState(form.adresa || '');
  const [markerPos, setMarkerPos] = useState(form.marker || null); // {lat, lon}
  const [addressError, setAddressError] = useState('');
  const [selectedCity, setSelectedCity] = useState(form.grad || '');
  const [cityOptions, setCityOptions] = useState([]);
  const [cityInput, setCityInput] = useState(form.grad || '');
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false);
  const [showLimitTooltip, setShowLimitTooltip] = useState(false);
  const [isAddressDropdownOpen, setIsAddressDropdownOpen] = useState(false);
  const mapRef = useRef();

  // Funkcija za konverziju stringa yyyy-mm-dd u Date objekat
  const parseDate = (str) => {
    if (!str) return null;
    const [year, month, day] = str.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day));
  };
  // Funkcija za formatiranje Date objekta u yyyy-mm-dd string
  const formatDate = (date) => {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  // Funkcija za konverziju stringa HH:mm u Date objekat
  const parseTime = (str) => {
    if (!str) return null;
    const [h, m] = str.split(':');
    return new Date(1970, 0, 1, Number(h), Number(m));
  };
  // Funkcija za formatiranje Date objekta u HH:mm string
  const formatTime = (date) => {
    if (!date) return '';
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  };

  // Dohvati predloge gradova iz Mapbox API
  useEffect(() => {
    if (cityInput.length > 2) {
      const searchQuery = `${cityInput}, Srbija`;
      fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?language=sr-Latn&access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A&limit=10&types=place`)
        .then(res => res.json())
        .then(data => {
          if (data.features) {
            setCityOptions(data.features);
          }
        });
    } else {
      setCityOptions([]);
    }
  }, [cityInput]);

  // Dohvati predloge adresa iz Mapbox API - samo za izabrani grad
  useEffect(() => {
    
    // Provera da li su vrednosti validne
    if (!addressInput || !selectedCity || typeof addressInput !== 'string' || typeof selectedCity !== 'string') {
      setAddressOptions([]);
      return;
    }
    
    if (addressInput.trim().length > 3 && selectedCity.trim().length > 0) {
      const searchQuery = `${addressInput.trim()}, ${selectedCity.trim()}, Srbija`;
      
      fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?language=sr-Latn&access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A&limit=5`)
        .then(res => res.json())
        .then(data => {
          if (data && data.features && Array.isArray(data.features)) {
            setAddressOptions(data.features);
          } else {
            setAddressOptions([]);
          }
        })
        .catch(error => {
          setAddressOptions([]);
        });
    } else {
      setAddressOptions([]);
    }
  }, [addressInput, selectedCity]);

  // Kada korisnik izabere predlog grada
  const handleCitySelect = (e, value) => {
    if (value && value.place_name) {
      const cityName = value.text || value.place_name.split(',')[0];
      setCityInput(cityName);
      setSelectedCity(cityName);
      onChange('grad', cityName);
      
      // Resetuj adresu i marker kada se promeni grad
      setAddressInput('');
      setMarkerPos(null);
      onChange('adresa', '');
      onChange('marker', null);
    }
  };

  // Kada se menja input za grad (direktno kucanje)
  const handleCityInputChange = (e, newInput) => {
    setCityInput(newInput);
    
    // Ako je input prazan, resetuj sve
    if (!newInput || newInput.trim() === '') {
      setSelectedCity('');
      onChange('grad', '');
      setAddressInput('');
      setMarkerPos(null);
      onChange('adresa', '');
      onChange('marker', null);
    }
  };

  // Kada korisnik izabere predlog adrese
  const handleAddressSelect = (e, value) => {
    if (value && value.center) {
      setAddressInput(value.place_name);
      setMarkerPos({ lat: value.center[1], lon: value.center[0] });
      setAddressError('');
      onChange('adresa', value.place_name);
      onChange('marker', { lat: value.center[1], lon: value.center[0] });
      // Zatvori dropdown nakon izbora
      setIsAddressDropdownOpen(false);
      // Grad se već čuva kada korisnik izabere grad
    }
  };

  // Kada se menja input za adresu (direktno kucanje)
  const handleAddressInputChange = (e, newInput) => {
    setAddressInput(newInput);
    onChange('adresa', newInput);
    
    // Ako je input prazan, ukloni marker sa mape
    if (!newInput || newInput.trim() === '') {
      setMarkerPos(null);
      onChange('marker', null);
    }
  };

  // Funkcija za proveru da li postoje greške
  const hasErrors = () => {
    return Object.keys(errors).length > 0;
  };

  // Funkcija za prikaz grešaka u snackbar-u
  const showErrors = () => {
    if (hasErrors()) {
      setShowErrorSnackbar(true);
    }
  };

  // Funkcija za zatvaranje snackbar-a
  const handleCloseSnackbar = () => {
    setShowErrorSnackbar(false);
  };

  // Funkcija za proveru limita karaktera
  const handleKeyDown = (e, maxLength) => {
    const currentLength = e.target.value.length;
    if (currentLength >= maxLength && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
      e.preventDefault();
      setShowLimitTooltip(true);
      setTimeout(() => setShowLimitTooltip(false), 2000);
    }
  };

  // Automatski prikaz grešaka kada se promene
  useEffect(() => {
    if (hasErrors()) {
      // Automatski prikaži greške nakon 2 sekunde
      const timer = setTimeout(() => {
        setShowErrorSnackbar(true);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [errors]);

  // Kada korisnik klikne na mapu
  // This useEffect is now redundant as MapClickMarker handles the click event.
  // Keeping it for now as it might be used for other map-related logic if needed.
  useEffect(() => {
    // This useEffect is now redundant as MapClickMarker handles the click event.
    // Keeping it for now as it might be used for other map-related logic if needed.
  }, [markerPos]); // Depend on markerPos to re-run if markerPos changes

  return (
    <div className="event-details-root">
      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
        <DatePicker
          label={t('create_event.form.details.start_date')}
          value={parseDate(form.datumOd)}
          onChange={date => {
            const newStartDate = formatDate(date);
            onChange('datumOd', newStartDate);
            // Resetuj kraj događaja ako je pre novog početka
            if (form.datumDo && newStartDate > form.datumDo) {
              onChange('datumDo', '');
            }
          }}
          format="dd.MM.yyyy"
          disablePast
          maxDate={(() => {
            const today = new Date();
            const maxDate = new Date(today);
            maxDate.setFullYear(today.getFullYear() + 1);
            return maxDate;
          })()}
          slotProps={{ textField: { 
            error: !!errors.datumOd, 
            helperText: errors.datumOd, 
            required: true, 
            className: 'event-details-field',
            variant: 'outlined'
          }}}
        />
        <DatePicker
          label={t('create_event.form.details.end_date')}
          value={parseDate(form.datumDo)}
          onChange={date => onChange('datumDo', formatDate(date))}
          format="dd.MM.yyyy"
          disablePast
          minDate={parseDate(form.datumOd)}
          maxDate={(() => {
            const today = new Date();
            const maxDate = new Date(today);
            maxDate.setFullYear(today.getFullYear() + 1);
            return maxDate;
          })()}
          disabled={!form.datumOd}
          slotProps={{ textField: { 
            error: !!errors.datumDo, 
            helperText: errors.datumDo || (!form.datumOd ? t('create_event.form.details.select-start-date') : ''), 
            required: true, 
            className: 'event-details-field',
            variant: 'outlined'
          }}}
        />
        <TimePicker
          label={t('create_event.form.details.start_time')}
          value={parseTime(form.vremePocetka)}
          onChange={date => onChange('vremePocetka', formatTime(date))}
          ampm={false}
          format="HH:mm"
          slotProps={{ textField: {
            error: !!errors.vremePocetka,
            helperText: errors.vremePocetka,
            required: true,
            className: 'event-details-field',
            variant: 'outlined'
          }}}
        />
      </LocalizationProvider>
      
      {/* Polje za izbor grada */}
      <Autocomplete
        freeSolo
        options={cityOptions}
        getOptionLabel={option => typeof option === 'string' ? option : (option.text || option.place_name.split(',')[0])}
        inputValue={cityInput}
        onInputChange={handleCityInputChange}
        onChange={handleCitySelect}
        renderInput={(params) => (
          <TextField
            {...params}
            label={t('create_event.form.details.location.select-city')}
            fullWidth
            required
            className="event-details-field"
            variant="outlined"
            helperText={t('create_event.form.details.location.helper-text')}
          />
        )}
      />
      
      {/* Polje za ulicu/lokaciju - aktivno tek kad je grad izabran */}
      <Autocomplete
        freeSolo
        options={addressOptions}
        getOptionLabel={option => typeof option === 'string' ? option : option.place_name}
        inputValue={addressInput}
        onInputChange={handleAddressInputChange}
        onChange={handleAddressSelect}
        disabled={!selectedCity}
        renderInput={(params) => (
          <TextField
            {...params}
            label={selectedCity ? `${t('create_event.form.details.location.input-address-or-location')} ${selectedCity}` : t('create_event.form.details.location.first-city')}
            fullWidth
            error={!!addressError}
            helperText={addressError || (selectedCity ? t('create_event.form.details.location.helper-text-input-address-or-map') : t('create_event.form.details.location.helper-text-disabled-input'))}
            variant="outlined"
            required
          />
        )}
      />
      <Box sx={{ mt: 2, mb: 1 }}>
        <Typography variant="body2" color="primary">
          {t('create_event.form.details.location.input-address-or-map')}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontStyle: 'italic' }}>
          💡 {t('create_event.form.details.location.double-click-hint')}
        </Typography>
        {markerPos && (
          <Typography variant="body2" color="secondary" sx={{ mt: 1 }}>
            {addressInput ? `${t('create_event.form.details.location.selected-address')}: ${addressInput}` : t('create_event.form.details.location.searching-address')}
          </Typography>
        )}
      </Box>
      <div style={{ marginTop: 8 }}>
        <MapContainer
          center={markerPos ? [markerPos.lat, markerPos.lon] : [44.7866, 20.4489]}
          zoom={markerPos ? 15 : 7}
          style={{ width: '100%', height: 350 }}
          scrollWheelZoom={true}
          ref={mapRef}
        >
          <TileLayer
            url="https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A"
            tileSize={512}
            zoomOffset={-1}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          {markerPos && <MapAutoCenter lat={markerPos.lat} lon={markerPos.lon} />}
          <MapClickMarker setMarkerPos={setMarkerPos} onChange={onChange} setAddressInput={setAddressInput} />
          {markerPos && (
            <Marker position={[markerPos.lat, markerPos.lon]} icon={markerIcon}>
              <Popup>{form.naziv || 'Event'}</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
      
      {/* Checkbox za besplatan događaj - zadržan ali bez polja za kapacitet */}
      <FormControlLabel
        control={
          <Checkbox
            checked={noTickets}
            onChange={(e) => onNoTicketsChange(e.target.checked)}
            name="noTickets"
            color="primary"
          />
        }
        label={t('create_event.form.details.free-event')}
      />

      {/* Dugme za prikaz grešaka */}
      {hasErrors() && (
        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Tooltip title={t('create_event.form.tickets.snackbar.main-msg')}>
            <IconButton
              onClick={showErrors}
              color="error"
              size="large"
              sx={{
                backgroundColor: 'error.light',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'error.main',
                }
              }}
            >
              <ErrorOutline />
            </IconButton>
          </Tooltip>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            {t('create_event.form.tickets.snackbar.main-msg')}
          </Typography>
        </Box>
      )}

             {/* Snackbar sa greškama */}
       <Snackbar
         open={showErrorSnackbar}
         autoHideDuration={10000}
         onClose={handleCloseSnackbar}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
       >
         <Alert 
           onClose={handleCloseSnackbar} 
           severity="error" 
           variant="filled"
           sx={{ width: '100%', maxWidth: '600px' }}
         >
           <Box sx={{ mb: 2 }}>
             <Typography variant="h6" sx={{ mb: 1 }}>
               {t('create_event.form.tickets.snackbar.header')}
             </Typography>
             {Object.entries(errors).map(([key, error]) => (
               <Typography key={key} variant="body2" sx={{ mb: 0.5 }}>
                 • {error}
               </Typography>
             ))}
           </Box>
         </Alert>
       </Snackbar>

       {/* Tooltip za limit karaktera */}
       <Snackbar
         open={showLimitTooltip}
         autoHideDuration={2000}
         onClose={() => setShowLimitTooltip(false)}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
       >
         <Alert 
           onClose={() => setShowLimitTooltip(false)} 
           severity="warning" 
           variant="filled"
           sx={{ width: 'auto', minWidth: '300px' }}
         >
           {t('create_event.max-length-text')}
         </Alert>
       </Snackbar>
     </div>
   );
 }
