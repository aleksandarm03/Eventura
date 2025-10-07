import React, { useState, useEffect } from 'react';
import { DatePicker, LocalizationProvider, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { srLatn } from 'date-fns/locale';
import { Chip, IconButton, TextField, Autocomplete, Box, Typography, Snackbar, Alert } from '@mui/material';
import { FaTimes as CloseIcon, FaPlus as AddIcon } from 'react-icons/fa';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { eventService } from '../../../services/eventService';
import { useTranslation } from "react-i18next"
import '../styles/BasicInfoTab.css';

// Marker icon setup
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// Map components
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
  const map = useMap();
  
  useEffect(() => {
    const handleMapClick = (e) => {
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
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [map, setMarkerPos, onChange, setAddressInput]);

  return null;
}

const BasicInfoTab = ({ eventData, onUpdate }) => {
  const { t } = useTranslation()

  const [isEditing, setIsEditing] = useState(false);
  const [isDaysExpanded, setIsDaysExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [addressOptions, setAddressOptions] = useState([]);
  const [addressInput, setAddressInput] = useState('');
  const [markerPos, setMarkerPos] = useState(null);
  const [addressError, setAddressError] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [formData, setFormData] = useState({
    naziv: eventData?.naziv || '',
    opis: eventData?.opis || '',
    kategorija: eventData?.kategorija || '',
    datumOd: eventData?.datumOd || '',
    datumDo: eventData?.datumDo || '',
    vremePocetka: eventData?.vremePocetka || '',
    grad: eventData?.lokacije && eventData.lokacije.length > 0 ? (eventData.lokacije[0].grad || eventData.lokacije[0].Grad) : '',
    adresa: eventData?.lokacije && eventData.lokacije.length > 0 ? (eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa) : '',
    slike: eventData?.slike || [],
    dobavljaciKategorije: eventData?.dobavljaciKategorije || []
  });
  const [daysData, setDaysData] = useState([]);
  const [noTickets, setNoTickets] = useState(false);

  // Dodaj state za pamćenje postojećih dana i warning modal
  const [existingDaysData, setExistingDaysData] = useState([]);
  const [showDateChangeWarning, setShowDateChangeWarning] = useState(false);
  const [pendingDateChange, setPendingDateChange] = useState(null);
  const [showLimitTooltip, setShowLimitTooltip] = useState(false);

  // Funkcija za proveru da li je događaj završen
  const isEventFinished = () => {
    // PRVO proveri da li je događaj draft - ako jeste, nikad nije završen
    if (!eventData?.objavljeno) {
      return false; // Draft događaji nikad nisu završeni
    }
    
    // Tek onda proveri datum završetka za objavljene događaje
    if (!eventData?.datumDo) return false;
    
    const endDate = new Date(eventData.datumDo);
    const today = new Date();
    
    // Resetuj vreme na 00:00:00 za tačno poređenje datuma
    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);
    
    return endDate < today;
  };

  // Funkcija za proveru da li je događaj besplatan - uklonjeno jer više ne koristimo kapacitet

  // Lista gradova u Srbiji
  const cities = [
    'Beograd', 'Novi Sad', 'Niš', 'Kragujevac', 'Subotica', 'Zrenjanin', 
    'Pančevo', 'Čačak', 'Kraljevo', 'Novi Pazar', 'Kruševac', 'Leskovac',
    'Užice', 'Vranje', 'Valjevo', 'Šabac', 'Sombor', 'Požarevac',
    'Pirot', 'Zaječar', 'Jagodina', 'Kikinda', 'Sremska Mitrovica',
    'Vršac', 'Bor', 'Prokuplje', 'Loznica', 'Smederevo', 'Inđija'
  ];

  // Inicijalizacija noTickets state-a
  useEffect(() => {
    setNoTickets(false); // Uklonjeno jer više ne koristimo kapacitet
  }, [eventData]);

  // Predefinisane kategorije dobavljača
  const predefinisaneKategorije = [
    { display: t('supplier-categories.audio'), value: 'Audio' },
    { display: t('supplier-categories.lighting'), value: 'Osvetljenje' },
    { display: t('supplier-categories.catering'), value: 'Ketering' },
    { display: t('supplier-categories.equipment'), value: 'Oprema' },
    { display: t('supplier-categories.photo_video'), value: 'Foto/Video' },
    { display: t('supplier-categories.entertainment'), value: 'Zabava' },
    { display: t('supplier-categories.security'), value: 'Obezbeđenje' },
    { display: t('supplier-categories.accommodation'), value: 'Smeštaj' },
    { display: t('supplier-categories.other'), value: 'Drugo' }
  ];

  // Funkcija za konverziju kategorija dobavljača iz baze u prikazne nazive
  const getSupplierCategoryDisplayName = (categoryFromDB) => {
    const categoryMap = {
      'Audio': t('supplier-categories.audio'),
      'Osvetljenje': t('supplier-categories.lighting'),
      'Ketering': t('supplier-categories.catering'),
      'Oprema': t('supplier-categories.equipment'),
      'Foto/Video': t('supplier-categories.photo_video'),
      'Zabava': t('supplier-categories.entertainment'),
      'Obezbeđenje': t('supplier-categories.security'),
      'Smeštaj': t('supplier-categories.accommodation'),
      'Drugo': t('supplier-categories.other')
    };
    
    return categoryMap[categoryFromDB] || categoryFromDB;
  };

  // Funkcija za generisanje dana na osnovu datuma
  const generateDays = (datumOd, datumDo, vremePocetka) => {
    if (!datumOd || !datumDo) return [];

    const startDate = parseDate(datumOd);
    const endDate = parseDate(datumDo);
    
    if (!startDate || !endDate) return [];
    
    const days = [];

    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dayDate = new Date(date);
      const isFirstDay = dayDate.getTime() === startDate.getTime();
      
      days.push({
        datum: formatDate(dayDate),
        vremePocetka: isFirstDay ? vremePocetka : '',
        vremeZavrsetka: '',
        opis: '',
        naziv: ''
      });
    }

    return days;
  };

  // Funkcija za proveru da li će se obrisati postojeći dani
  const willDeleteExistingDays = (newStartDate, newEndDate) => {
    if (!existingDaysData.length) return false;
    
    const currentStartDate = parseDate(eventData?.datumOd);
    const currentEndDate = parseDate(eventData?.datumDo);
    
    if (!currentStartDate || !currentEndDate) return false;
    
    // Ako se menja datum početka, proveri da li će se obrisati postojeći dani
    if (newStartDate !== eventData?.datumOd) {
      const newStart = parseDate(newStartDate);
      if (newStart && newStart > currentStartDate) {
        // Ako se datum početka pomera unapred, postojeći dani će biti obrisani
        return true;
      }
    }
    
    // Ako se menja datum završetka, proveri da li će se obrisati postojeći dani
    if (newEndDate !== eventData?.datumDo) {
      const newEnd = parseDate(newEndDate);
      if (newEnd && newEnd < currentEndDate) {
        // Ako se datum završetka pomera unazad, postojeći dani će biti obrisani
        return true;
      }
    }
    
    return false;
  };

  // Funkcija za generisanje dana sa pamćenjem postojećih podataka
  const generateDaysWithMemory = (datumOd, datumDo, vremePocetka) => {
    if (!datumOd || !datumDo) return [];

    const startDate = parseDate(datumOd);
    const endDate = parseDate(datumDo);
    
    if (!startDate || !endDate) return [];
    
    const days = [];
    // Uvek koristi trenutne dane iz eventData, ne existingDaysData
    const currentDani = eventData?.dani || [];
    
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const dayDate = new Date(date);
      const isFirstDay = dayDate.getTime() === startDate.getTime();
      
      // Pokušaj da pronađeš postojeći dan sa istim datumom
      const existingDay = currentDani.find(existingDay => {
        const existingDate = parseDate(existingDay.datum);
        if (!existingDate) return false;
        
        const existingDateOnly = new Date(existingDate);
        const dayDateOnly = new Date(dayDate);
        existingDateOnly.setHours(0, 0, 0, 0);
        dayDateOnly.setHours(0, 0, 0, 0);
        
        return existingDateOnly.getTime() === dayDateOnly.getTime();
      });
      
      days.push({
        datum: formatDate(dayDate),
        // Sačuvaj postojeće podatke ako postoje, inače koristi default
        vremePocetka: existingDay?.vremePocetka || (isFirstDay ? vremePocetka : ''),
        vremeZavrsetka: existingDay?.vremeZavrsetka || '',
        naziv: existingDay?.naziv || '',
        opis: existingDay?.opis || '',
        // Sačuvaj prijavljene podatke ako postoje
        prijavljeniDobavljaci: existingDay?.prijavljeniDobavljaci || [],
        prijavljeniResursi: existingDay?.prijavljeniResursi || []
      });
    }

    return days;
  };

  // Funkcija za proveru da li su datumi dana kompatibilni
  const areDaysCompatible = (existingDays, newDays) => {
    if (existingDays.length !== newDays.length) return false;
    
    return existingDays.every((existingDay, index) => {
      const newDay = newDays[index];
      const existingDate = new Date(existingDay.datum);
      const newDate = new Date(newDay.datum);
      
      // Resetuj vreme na 00:00:00 za tačno poređenje datuma
      existingDate.setHours(0, 0, 0, 0);
      newDate.setHours(0, 0, 0, 0);
      
      return existingDate.getTime() === newDate.getTime();
    });
  };

  // Funkcija za konverziju stringa u Date objekat (podržava ISO format i yyyy-mm-dd)
  const parseDate = (str) => {
    if (!str) return null;
    
    // Ako je ISO format (2025-07-31T00:00:00.000Z)
    if (str.includes('T')) {
      return new Date(str);
    }
    
    // Ako je yyyy-mm-dd format
    if (str.includes('-') && !str.includes('T')) {
      const [year, month, day] = str.split('-');
      return new Date(Number(year), Number(month) - 1, Number(day));
    }
    
    // Ako je dd.mm.yyyy format
    if (str.includes('.')) {
      const [day, month, year] = str.split('.');
      return new Date(Number(year), Number(month) - 1, Number(day));
    }
    
    return null;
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

  // Funkcija za prikaz datuma u formatu dd.mm.yyyy
  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return 'Nije uneto';
    
    try {
      let date;
      
      // Ako je ISO format (2025-07-31T00:00:00.000Z)
      if (dateStr.includes('T')) {
        date = new Date(dateStr);
      }
      // Ako je yyyy-mm-dd format
      else if (dateStr.includes('-') && !dateStr.includes('T')) {
        const [year, month, day] = dateStr.split('-');
        date = new Date(Number(year), Number(month) - 1, Number(day));
      }
      // Ako je već dd.mm.yyyy format
      else if (dateStr.includes('.')) {
        return dateStr; // Već je u ispravnom formatu
      }
      // Pokušaj da parsiraš kao Date objekat
      else {
        date = new Date(dateStr);
      }
      
      if (isNaN(date.getTime())) {
        return 'Nije uneto';
      }
      
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}.${month}.${year}`;
    } catch (error) {
      return 'Nije uneto';
    }
  };

  // Funkcija za ažuriranje dana kada se promene glavni datumi
  useEffect(() => {
    if (formData.datumOd && formData.datumDo) {
      // Proveri da li će se obrisati postojeći dani
      if (willDeleteExistingDays(formData.datumOd, formData.datumDo)) {
        setShowDateChangeWarning(true);
        setPendingDateChange({ datumOd: formData.datumOd, datumDo: formData.datumDo });
        return; // Ne generišu se novi dani dok se ne potvrdi promena
      }
      
      const newDays = generateDaysWithMemory(formData.datumOd, formData.datumDo, formData.vremePocetka);
      setDaysData(newDays);
      
      // Ažuriraj i existingDaysData sa novim danima koji imaju prijavljene podatke
      setExistingDaysData(newDays);
    }
  }, [formData.datumOd, formData.datumDo, formData.vremePocetka]); // Uklonjen existingDaysData dependency

  // Funkcija za geocoding adrese
  const geocodeAddress = async (address, city) => {
    if (!address || !city) return null;
    
    try {
      const searchQuery = `${address}, ${city}, Srbija`;
      const response = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?language=sr-Latn&access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A&limit=1`);
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        return {
          lat: feature.center[1],
          lon: feature.center[0]
        };
      }
    } catch (error) {
      console.error('Greška pri geocoding-u:', error);
    }
    return null;
  };

  // Ažuriranje formData kada se promeni eventData
  useEffect(() => {
    if (eventData) {
      const currentGrad = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].grad || eventData.lokacije[0].Grad || '' : '';
      const currentAdresa = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa || '' : '';
      
      setFormData({
        naziv: eventData.naziv || '',
        opis: eventData.opis || '',
        kategorija: eventData.kategorija || '',
        datumOd: eventData.datumOd || '',
        datumDo: eventData.datumDo || '',
        vremePocetka: eventData.vremePocetka || '',
        grad: currentGrad,
        adresa: currentAdresa,
        slike: eventData.slike || [],
        dobavljaciKategorije: eventData.dobavljaciKategorije || []
      });

      // Inicijalizuj location states
      setSelectedCity(currentGrad);
      setAddressInput(currentAdresa);
      
      // Prvo pokušaj da postaviš marker iz postojećih koordinata
      if (eventData.lokacije && eventData.lokacije.length > 0 && eventData.lokacije[0].Markeri && eventData.lokacije[0].Markeri.length > 0) {
        const marker = eventData.lokacije[0].Markeri[0];
        setMarkerPos({ lat: marker.Lat || marker.lat, lon: marker.Lon || marker.lon });
      } else if (currentAdresa && currentGrad) {
        // Ako nema koordinata, pokušaj geocoding adrese
        geocodeAddress(currentAdresa, currentGrad).then(coords => {
          if (coords) {
            setMarkerPos(coords);
          } else {
            setMarkerPos(null);
          }
        });
      } else {
        setMarkerPos(null);
      }

      // Ažuriraj daysData ako postoje dani u eventData
      if (eventData.dani && Array.isArray(eventData.dani) && eventData.dani.length > 0) {
        setDaysData(eventData.dani.map(day => ({
          datum: day.datum || '',
          naziv: day.naziv || '',
          opis: day.opis || '',
          vremePocetka: day.vremePocetka || '',
          vremeZavrsetka: day.vremeZavrsetka || ''
        })));
        setExistingDaysData(eventData.dani.map(day => ({
          datum: day.datum || '',
          naziv: day.naziv || '',
          opis: day.opis || '',
          vremePocetka: day.vremePocetka || '',
          vremeZavrsetka: day.vremeZavrsetka || '',
          // Dodaj prijavljene podatke
          prijavljeniDobavljaci: day.prijavljeniDobavljaci || [],
          prijavljeniResursi: day.prijavljeniResursi || []
        })));
      } else if (eventData.datumOd && eventData.datumDo) {
        // Ako nema dana, generiši ih na osnovu datuma
        const newDays = generateDays(eventData.datumOd, eventData.datumDo, eventData.vremePocetka);
        setDaysData(newDays);
      }
    }
  }, [eventData]);

  // Dohvati predloge adresa iz Mapbox API - samo za izabrani grad
  useEffect(() => {
    if (addressInput.length > 3 && selectedCity) {
      const searchQuery = `${addressInput}, ${selectedCity}, Srbija`;
      fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?language=sr-Latn&access_token=pk.eyJ1IjoiYWxla3NhbmRhcm0wMyIsImEiOiJjbWQwYnNpZ2gxN2VpMmpzYXV0ZDBoMnhzIn0.SV5Gdh31LeKnUpQsbWb4-A&limit=5`)
        .then(res => res.json())
        .then(data => {
          if (data.features) {
            setAddressOptions(data.features);
          }
        });
    } else {
      setAddressOptions([]);
    }
  }, [addressInput, selectedCity]);

  // Geocoding adrese kada se promeni grad ili adresa
  useEffect(() => {
    if (formData.grad && formData.adresa && !markerPos) {
      geocodeAddress(formData.adresa, formData.grad).then(coords => {
        if (coords) {
          setMarkerPos(coords);
        }
      });
    }
  }, [formData.grad, formData.adresa, markerPos]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Kada korisnik izabere predlog adrese
  const handleAddressSelect = (e, value) => {
    if (value && value.center) {
      setAddressInput(value.place_name);
      setMarkerPos({ lat: value.center[1], lon: value.center[0] });
      setAddressError('');
      handleInputChange('adresa', value.place_name);
      handleInputChange('marker', { lat: value.center[1], lon: value.center[0] });
    }
  };

  // Nova verzija funkcije handleCitySelect
  const handleCitySelect = (e, newValue) => {
    const previousCity = selectedCity;
    setSelectedCity(newValue);
    handleInputChange('grad', newValue);
    // Reset adresu i marker ako se promeni grad
    if (newValue !== previousCity) {
      setAddressInput('');
      handleInputChange('adresa', '');
      setMarkerPos(null);
    }
  };

  // Kada korisnik ručno unese adresu
  const handleAddressInputChange = (e, newInput) => {
    setAddressInput(newInput);
    handleInputChange('adresa', newInput);
    
    // Reset marker ako se ručno menja adresa
    if (newInput !== addressInput) {
      setMarkerPos(null);
    }
  };

  // Kada korisnik izabere grad iz padajuće liste
  const handleCityInputChange = (event, newInputValue) => {
    // Ako se obriše grad, resetuj adresu
    if (!newInputValue) {
      setAddressInput('');
      handleInputChange('adresa', '');
      setMarkerPos(null);
    }
  };

  // Funkcije za upravljanje kategorijama dobavljača
  const handleAddDobavljacKategorija = (kategorija) => {
    if (!formData.dobavljaciKategorije.includes(kategorija)) {
      setFormData(prev => ({
        ...prev,
        dobavljaciKategorije: [...prev.dobavljaciKategorije, kategorija]
      }));
    }
  };

  const handleRemoveDobavljacKategorija = (kategorija) => {
    setFormData(prev => ({
      ...prev,
      dobavljaciKategorije: prev.dobavljaciKategorije.filter(k => k !== kategorija)
    }));
  };

  const handleDayChange = (dayIndex, field, value) => {
    setDaysData(prev => prev.map((day, index) => 
      index === dayIndex ? { ...day, [field]: value } : day
    ));
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      // Koristi eventData.id umesto eventData._id
      const eventId = eventData?.id;
      
      if (!eventId) {
        throw new Error('ID događaja nije dostupan');
      }

      // Pripremi podatke za ažuriranje - uključi sve postojeće podatke
      const eventBody = {
        naziv: formData.naziv,
        opis: formData.opis,
        kategorija: formData.kategorija,
        // Zadrži postojeće slike
        slike: eventData.slike || [],
        datumOd: formData.datumOd,
        datumDo: formData.datumDo,
        vremePocetka: formData.vremePocetka,
        lokacije: [{
          grad: formData.grad,
          mapa: formData.adresa,
          // Zadrži postojeće markere ako postoje
          markeri: eventData.lokacije && eventData.lokacije.length > 0 && eventData.lokacije[0].Markeri
            ? eventData.lokacije[0].Markeri.map(marker => ({
                lat: marker.Lat || marker.lat,
                lon: marker.Lon || marker.lon,
                naziv: marker.Naziv || marker.naziv || 'Lokacija događaja',
                boja: marker.Boja || marker.boja || '#ff0000',
                velicina: marker.Velicina || marker.velicina || 'medium'
              }))
            : []
        }],
        // Uklonjen kapacitet jer više ne koristimo to polje
        // Zadrži postojeće tipove ulaznica
        tipoviUlaznica: eventData.tipoviUlaznica || [],
        dobavljaciKategorije: formData.dobavljaciKategorije,
        dani: daysData.map(day => ({
          datum: day.datum,
          naziv: day.naziv,
          opis: day.opis,
          vremePocetka: day.vremePocetka,
          vremeZavrsetka: day.vremeZavrsetka,
          // Dodaj prijavljene podatke
          prijavljeniDobavljaci: day.prijavljeniDobavljaci || [],
          prijavljeniResursi: day.prijavljeniResursi || []
        })),
        // Zadrži postojeće kupljene karte
        kupljeneKarte: eventData.kupljeneKarte || [],
        // Zadrži postojeće resurse
        resursi: eventData.resursi || [],
        // Zadrži postojeće promo kodove
        promoKodovi: eventData.promoKodovi || [],
        // Zadrži postojeći blog
        blog: eventData.blog || '',
        // Zadrži postojeću ponudu smeštaja
        smestajPonuda: eventData.smestajPonuda || '',
        // Zadrži postojeće prijavljene dobavljače
        prijavljeniDobavljaci: eventData.prijavljeniDobavljaci || [],
        // Zadrži postojeće objavljeno stanje
        objavljeno: eventData.objavljeno || false
      };

      // Koristi PATCH za delimično ažuriranje - šalji samo promenjena polja
      const updates = {};
      
      // Dodaj samo polja koja su se promenila
      if (formData.naziv !== eventData.naziv) updates.naziv = formData.naziv;
      if (formData.opis !== eventData.opis) updates.opis = formData.opis;
      if (formData.kategorija !== eventData.kategorija) updates.kategorija = formData.kategorija;
      if (formData.datumOd !== eventData.datumOd) updates.datumOd = formData.datumOd;
      if (formData.datumDo !== eventData.datumDo) updates.datumDo = formData.datumDo;
      if (formData.vremePocetka !== eventData.vremePocetka) updates.vremePocetka = formData.vremePocetka;
      if (JSON.stringify(formData.dobavljaciKategorije) !== JSON.stringify(eventData.dobavljaciKategorije)) {
        updates.dobavljaciKategorije = formData.dobavljaciKategorije;
      }
      
      // Uvek zadrži postojeće slike
      if (eventData.slike && eventData.slike.length > 0) {
        updates.slike = eventData.slike;
      }
      
      // Proveri da li su se lokacije promenile
      const currentGrad = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].grad || eventData.lokacije[0].Grad : '';
      const currentAdresa = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa : '';
      if (formData.grad !== currentGrad || formData.adresa !== currentAdresa || markerPos) {
        // Ako ima novi marker, koristi njega, inače zadrži postojeće
        const newMarkeri = markerPos ? [{
          lat: markerPos.lat,
          lon: markerPos.lon,
          naziv: 'Lokacija događaja',
          boja: '#ff0000',
          velicina: 'medium'
        }] : (eventData.lokacije && eventData.lokacije.length > 0 && eventData.lokacije[0].Markeri
          ? eventData.lokacije[0].Markeri.map(marker => ({
              lat: marker.Lat || marker.lat,
              lon: marker.Lon || marker.lon,
              naziv: marker.Naziv || marker.naziv || 'Lokacija događaja',
              boja: marker.Boja || marker.boja || '#ff0000',
              velicina: marker.Velicina || marker.velicina || 'medium'
            }))
          : []);
        
        updates.lokacije = [{
          grad: formData.grad,
          mapa: formData.adresa,
          markeri: newMarkeri
        }];
      }
      
      // Proveri da li su se datumi promenili
      const datesChanged = formData.datumOd !== eventData.datumOd || formData.datumDo !== eventData.datumDo;
      
      // Definiši currentDani na početku
      const currentDani = eventData.dani || [];
      
      if (datesChanged) {
        // Ako su se datumi promenili, generiši nove dane
        // Prijavljeni podaci se brišu u backend-u, ali čuvaju se osnovni podaci o danima
        const newDani = daysData.map((day) => {
          // Pokušaj da pronađeš postojeći dan sa istim datumom (ne po indeksu!)
          const existingDay = currentDani.find(existingDay => {
            const existingDate = parseDate(existingDay.datum);
            const dayDate = parseDate(day.datum);
            if (!existingDate || !dayDate) return false;
            
            const existingDateOnly = new Date(existingDate);
            const dayDateOnly = new Date(dayDate);
            existingDateOnly.setHours(0, 0, 0, 0);
            dayDateOnly.setHours(0, 0, 0, 0);
            
            return existingDateOnly.getTime() === dayDateOnly.getTime();
          });
          
          return {
            datum: day.datum,
            naziv: day.naziv,
            opis: day.opis,
            vremePocetka: day.vremePocetka,
            vremeZavrsetka: day.vremeZavrsetka,
            // Prijavljeni podaci se brišu kada se datumi menjaju
            prijavljeniDobavljaci: [],
            prijavljeniResursi: []
          };
        });
        
        updates.dani = newDani;
      } else {
        // Ako se datumi nisu promenili, proveri da li su se promenili detalji dana
        const newDani = daysData.map((day) => {
          // Pokušaj da pronađeš postojeći dan sa istim datumom (ne po indeksu!)
          const existingDay = currentDani.find(existingDay => {
            const existingDate = parseDate(existingDay.datum);
            const dayDate = parseDate(day.datum);
            if (!existingDate || !dayDate) return false;
            
            const existingDateOnly = new Date(existingDate);
            const dayDateOnly = new Date(dayDate);
            existingDateOnly.setHours(0, 0, 0, 0);
            dayDateOnly.setHours(0, 0, 0, 0);
            
            return existingDateOnly.getTime() === dayDateOnly.getTime();
          });
          
          return {
            datum: day.datum,
            naziv: day.naziv,
            opis: day.opis,
            vremePocetka: day.vremePocetka,
            vremeZavrsetka: day.vremeZavrsetka,
            // Prijavljeni podaci se ne menjaju kada se datumi ne menjaju
            prijavljeniDobavljaci: existingDay?.prijavljeniDobavljaci || [],
            prijavljeniResursi: existingDay?.prijavljeniResursi || []
          };
        });
        
        updates.dani = newDani;
      }
      
      // Ako ima promena, pošalji PATCH zahtev
      if (Object.keys(updates).length > 0) {
        try {
          // Pozovi callback funkciju za ažuriranje
          if (onUpdate && typeof onUpdate === 'function') {
            await onUpdate(updates);
          }
          setSnackbar({
            open: true,
            message: t('edit-event.basic-information.snackbar-messages.succesfull-save'),
            severity: 'success'
          });
          setIsEditing(false);
        } catch (error) {
          console.error('Error updating event:', error);
          setSnackbar({
            open: true,
            message: error.message || t('edit-event.basic-information.snackbar-messages.update-error'),
            severity: 'error'
          });
        }
      } else {
        setSnackbar({
          open: true,
          message: t('edit-event.basic-information.snackbar-messages.np-update'),
          severity: 'info'
        });
        setIsEditing(false);
        console.log('No changes detected');
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: error.message || t('edit-event.basic-information.snackbar-messages.update-error'),
        severity: 'error'
      });
      console.error('Error updating event:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (eventData) {
      const currentGrad = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].grad || eventData.lokacije[0].Grad || '' : '';
      const currentAdresa = eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa || '' : '';
      
      setFormData({
        naziv: eventData.naziv || '',
        opis: eventData.opis || '',
        kategorija: eventData.kategorija || '',
        datumOd: eventData.datumOd || '',
        datumDo: eventData.datumDo || '',
        vremePocetka: eventData.vremePocetka || '',
        grad: currentGrad,
        adresa: currentAdresa,
        slike: eventData.slike || [],
        dobavljaciKategorije: eventData.dobavljaciKategorije || []
      });
      
      // Reset location-related states
      setSelectedCity(currentGrad);
      setAddressInput(currentAdresa);
      
      // Reset marker position
      if (eventData.lokacije && eventData.lokacije.length > 0 && eventData.lokacije[0].Markeri && eventData.lokacije[0].Markeri.length > 0) {
        const marker = eventData.lokacije[0].Markeri[0];
        setMarkerPos({ lat: marker.Lat || marker.lat, lon: marker.Lon || marker.lon });
      } else {
        setMarkerPos(null);
      }
    }
    setIsEditing(false);
    setNoTickets(false); // Uklonjeno jer više ne koristimo kapacitet
  };

  // Funkcija za potvrdu promene datuma
  const confirmDateChange = () => {
    if (pendingDateChange) {
      // Generišu se novi dani bez postojećih podataka
      const newDays = generateDays(pendingDateChange.datumOd, pendingDateChange.datumDo, formData.vremePocetka);
      setDaysData(newDays);
      
      // Resetuj warning state
      setShowDateChangeWarning(false);
      setPendingDateChange(null);
    }
  };

  // Funkcija za odustajanje od promene datuma
  const cancelDateChange = () => {
    // Vrati na prethodne datume
    setFormData(prev => ({
      ...prev,
      datumOd: eventData?.datumOd || '',
      datumDo: eventData?.datumDo || ''
    }));
    
    // Vrati na postojeće dane
    if (existingDaysData.length > 0) {
      setDaysData(existingDaysData.map(day => ({
        datum: day.datum || '',
        naziv: day.naziv || '',
        opis: day.opis || '',
        vremePocetka: day.vremePocetka || '',
        vremeZavrsetka: day.vremeZavrsetka || ''
      })));
    }
    
    setShowDateChangeWarning(false);
    setPendingDateChange(null);
  };

  const kategorije = [
    { display: t('edit-event.basic-information.category.concert'), value: 'Koncert' },
    { display: t('edit-event.basic-information.category.festival'), value: 'Festival' },
    { display: t('edit-event.basic-information.category.sports'), value: 'Sportski događaj' },
    { display: t('edit-event.basic-information.category.educational'), value: 'Edukativni događaj' },
    { display: t('edit-event.basic-information.category.job'), value: 'Poslovni događaj' },
    { display: t('edit-event.basic-information.category.exhibition-or-artistic'), value: 'Izložba i umetnički performans' },
    { display: t('edit-event.basic-information.category.gaming'), value: 'Gejming i e-sport događaj' },
    { display: t('edit-event.basic-information.category.other'), value: 'Ostalo' }
  ];

  // Funkcija za rukovanje tooltip-om kada se dostigne limit karaktera
  const handleKeyDown = (e) => {
    const target = e.target;
    if (target.value && target.value.length >= target.maxLength) {
      setShowLimitTooltip(true);
      setTimeout(() => setShowLimitTooltip(false), 2000);
    }
  };

  // Funkcija za konverziju kategorija iz baze u prikazne nazive
  const getCategoryDisplayName = (categoryFromDB) => {
    const categoryMap = {
      'Koncert': t('edit-event.basic-information.category.concert'),
      'Festival': t('edit-event.basic-information.category.festival'),
      'Sportski događaj': t('edit-event.basic-information.category.sports'),
      'Edukativni događaj': t('edit-event.basic-information.category.educational'),
      'Poslovni događaj': t('edit-event.basic-information.category.job'),
      'Izložba i umetnički performans': t('edit-event.basic-information.category.exhibition-or-artistic'),
      'Gejming i e-sport događaj': t('edit-event.basic-information.category.gaming'),
      'Ostalo': t('edit-event.basic-information.category.other')
    };
    
    return categoryMap[categoryFromDB] || categoryFromDB;
  };

  if (!eventData) {
    return <div>{t('edit-event.basic-information.loading')}</div>;
  }

  return (
    <div className="basic-info-container">
      {/* Header Section */}
      <div className="header-section">
        <h1 className="header-title">{t('edit-event.basic-information.main-header')}</h1>
        <p className="header-subtitle">
          {t('edit-event.basic-information.header-desc')}
        </p>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center' }}>
          {!isEditing ? (
            <>
              <button 
                className="edit-button"
                onClick={() => {
                  setIsEditing(true);
                }}
                disabled={isEventFinished()}
                style={{
                  opacity: isEventFinished() ? 0.5 : 1,
                  cursor: isEventFinished() ? 'not-allowed' : 'pointer'
                }}
              >
                <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                {t('edit-event.basic-information.edit-button.edit')}
              </button>
              
              {/* Discrete warning message for published or finished events */}
              {(eventData?.objavljeno || isEventFinished()) && (
                <div style={{
                  color: '#666',
                  fontSize: '14px',
                  marginLeft: '16px',
                  fontStyle: 'italic'
                }}>
                  {isEventFinished() 
                    ? t('edit-event.basic-information.event-info.event-finished-warning-message')
                    : t('edit-event.basic-information.event-info.published-event-warning-message')
                  }
                </div>
              )}
            </>
          ) : (
            <>
              <button 
                className="save-button"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <svg className="spinner" viewBox="0 0 50 50">
                    <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5"></circle>
                  </svg>
                ) : (
                  <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
                {isSaving ? t('edit-event.basic-information.edit-button.saving') : t('edit-event.basic-information.edit-button.save')}
              </button>
              <button 
                className="cancel-button"
                onClick={() => {
                  handleCancel();
                }}
                disabled={isSaving}
              >
                {t('edit-event.basic-information.edit-button.cancel')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Form Content */}
      <div className="form-content">
        {/* Main Form Card */}
        <div className="main-form-card">
          <h2 className="card-title">
            <svg className="card-icon" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
              {t('edit-event.basic-information.event-info.main-header')}
          </h2>
          
          <div className="form-grid">
            {/* Naziv */}
            <div className="form-field event-name-field">
              <label className="field-label">{t('edit-event.basic-information.event-info.event-name')}</label>
              {isEditing ? (
                <input
                  type="text"
                  className="field-input"
                  value={formData.naziv}
                  onChange={(e) => handleInputChange('naziv', e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={100}
                  placeholder={t('edit-event.basic-information.event-info.event-name-placeholder')}
                />
              ) : (
                <div className="field-value" style={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto',
                  maxWidth: '100%'
                }}>
                  {eventData?.naziv || t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>

            {/* Opis */}
            <div className="form-field event-description-field">
              <label className="field-label">{t('edit-event.basic-information.event-info.event-desc')}</label>
              {isEditing ? (
                <textarea
                  className="field-input textarea-field"
                  value={formData.opis}
                  onChange={(e) => handleInputChange('opis', e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={500}
                  placeholder={t('edit-event.basic-information.event-info.event-desc-placeholder')}
                />
              ) : (
                <div className="field-value" style={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto',
                  maxWidth: '100%'
                }}>
                  {eventData?.opis || t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>

            {/* Datum od */}
            <div className="form-field">
              <label className="field-label">{t('edit-event.basic-information.event-info.event-start-date')}</label>
              {isEditing ? (
                <>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                    <DatePicker
                      value={parseDate(formData.datumOd)}
                      onChange={date => {
                        const newStartDate = formatDate(date);
                        handleInputChange('datumOd', newStartDate);
                        // Resetuj kraj događaja ako je pre novog početka
                        if (formData.datumDo && newStartDate > formData.datumDo) {
                          handleInputChange('datumDo', '');
                        }
                      }}
                      format="dd.MM.yyyy"
                      disablePast
                      disabled={eventData?.objavljeno}
                      slotProps={{ 
                        textField: { 
                          className: 'field-input',
                          placeholder: 'dd.mm.yyyy',
                          helperText: eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : ''
                        }
                      }}
                    />
                  </LocalizationProvider>
                  {/* Crvena poruka upozorenja */}
                  <div style={{ 
                    color: '#d32f2f', 
                    fontSize: '12px', 
                    marginTop: '4px', 
                    fontStyle: 'italic',
                    fontWeight: '500'
                  }}>
                    {t('edit-event.basic-information.attention-date-change')}
                  </div>
                </>
              ) : (
                <div className="field-value">
                  {formatDisplayDate(eventData?.datumOd)}
                </div>
              )}
            </div>

            {/* Datum do */}
            <div className="form-field">
              <label className="field-label">{t('edit-event.basic-information.event-info.event-end-date')}</label>
              {isEditing ? (
                <>
                  <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                    <DatePicker
                      value={parseDate(formData.datumDo)}
                      onChange={date => handleInputChange('datumDo', formatDate(date))}
                      format="dd.MM.yyyy"
                      disablePast
                      minDate={parseDate(formData.datumOd)}
                      disabled={!formData.datumOd || eventData?.objavljeno}
                      slotProps={{ 
                        textField: { 
                          className: 'field-input',
                          placeholder: 'dd.mm.yyyy',
                          helperText: eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : (!formData.datumOd ? t('edit-event.basic-information.event-info.select-start-date') : '')
                        }
                      }}
                    />
                  </LocalizationProvider>
                </>
              ) : (
                <div className="field-value">
                  {formatDisplayDate(eventData?.datumDo)}
                </div>
              )}
            </div>

            {/* Vreme početka */}
            <div className="form-field">
              <label className="field-label">{t('edit-event.basic-information.event-info.event-start-time')}</label>
              {isEditing ? (
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                  <TimePicker
                    value={parseTime(formData.vremePocetka)}
                    onChange={date => handleInputChange('vremePocetka', formatTime(date))}
                    ampm={false}
                    format="HH:mm"
                    disabled={eventData?.objavljeno}
                    slotProps={{ 
                      textField: { 
                        className: 'field-input',
                        placeholder: 'hh:mm',
                        helperText: eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : ''
                      }
                    }}
                  />
                </LocalizationProvider>
              ) : (
                <div className="field-value">
                  {eventData?.vremePocetka || t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>

            {/* Dani događaja - Expandable sekcija */}
            <div className="form-field days-section">
              <div className="days-header" onClick={() => setIsDaysExpanded(!isDaysExpanded)}>
                <div className="days-title">
                  <svg className="days-icon" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                  <span>{t('edit-event.basic-information.event-info.event-days.main-header')} ({daysData.length} {t('edit-event.basic-information.event-info.event-days.days')})</span>
                </div>
                <svg 
                  className={`expand-icon ${isDaysExpanded ? 'expanded' : ''}`} 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </div>
              
              <div className={`days-content ${isDaysExpanded ? 'expanded' : ''}`}>
                {daysData.map((day, index) => (
                  <div key={index} className="day-item">
                    <div className="day-header">
                      <span className="day-number">{t('edit-event.basic-information.event-info.event-days.each-day.day')} {index + 1}</span>
                      <span className="day-date">{formatDisplayDate(day.datum)}</span>
                    </div>
                    
                    <div className="day-fields">
                      <div className="day-field">
                        <label>{t('edit-event.basic-information.event-info.event-days.each-day.day-name')}</label>
                        {isEditing ? (
                          <input
                            type="text"
                            className="field-input"
                            value={day.naziv}
                            onChange={(e) => handleDayChange(index, 'naziv', e.target.value)}
                            onKeyDown={handleKeyDown}
                            maxLength={100}
                            placeholder={t('edit-event.basic-information.event-info.event-days.each-day.day-name-placeholder')}
                          />
                        ) : (
                          <div className="field-value">
                            {day.naziv || t('edit-event.basic-information.event-info.no-input')}
                          </div>
                        )}
                      </div>
                      
                      <div className="day-field">
                        <label>{t('edit-event.basic-information.event-info.event-days.each-day.day-desc')}</label>
                        {isEditing ? (
                          <textarea
                            className="field-input textarea-field"
                            value={day.opis}
                            onChange={(e) => handleDayChange(index, 'opis', e.target.value)}
                            onKeyDown={handleKeyDown}
                            maxLength={300}
                            placeholder={t('edit-event.basic-information.event-info.event-days.each-day.day-desc-placeholder')}
                          />
                        ) : (
                          <div className="field-value">
                            {day.opis || t('edit-event.basic-information.event-info.no-input')}
                          </div>
                        )}
                      </div>
                      
                      <div className="day-time-fields">
                        <div className="day-field">
                          <label>{t('edit-event.basic-information.event-info.event-days.each-day.day-start-time')}</label>
                          {isEditing ? (
                            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                              <TimePicker
                                value={parseTime(day.vremePocetka)}
                                onChange={date => handleDayChange(index, 'vremePocetka', formatTime(date))}
                                ampm={false}
                                format="HH:mm"
                                disabled={eventData?.objavljeno}
                                slotProps={{ 
                                  textField: { 
                                    className: 'field-input',
                                    placeholder: 'hh:mm',
                                    helperText: eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : ''
                                  }
                                }}
                              />
                            </LocalizationProvider>
                          ) : (
                            <div className="field-value">
                              {day.vremePocetka || t('edit-event.basic-information.event-info.no-input')}
                            </div>
                          )}
                        </div>
                        
                        <div className="day-field">
                          <label>{t('edit-event.basic-information.event-info.event-days.each-day.day-end-time')}</label>
                          {isEditing ? (
                            <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                              <TimePicker
                                value={parseTime(day.vremeZavrsetka)}
                                onChange={date => handleDayChange(index, 'vremeZavrsetka', formatTime(date))}
                                ampm={false}
                                format="HH:mm"
                                disabled={eventData?.objavljeno}
                                slotProps={{ 
                                  textField: { 
                                    className: 'field-input',
                                    placeholder: 'hh:mm',
                                    helperText: eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : ''
                                  }
                                }}
                              />
                            </LocalizationProvider>
                          ) : (
                            <div className="field-value">
                              {day.vremeZavrsetka || t('edit-event.basic-information.event-info.no-input')}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="sidebar">
          {/* Location Card */}
          <div className="sidebar-card location">
            <h3 className="sidebar-card-title">
              <svg className="sidebar-card-icon" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              {t('edit-event.basic-information.location.location')}
            </h3>
            <div className="sidebar-field">
              <div className="sidebar-field-label">{t('edit-event.basic-information.location.city')}</div>
              {isEditing ? (
                <Autocomplete
                  options={cities}
                  value={selectedCity}
                  onChange={handleCitySelect}
                  onInputChange={handleCityInputChange}
                  disabled={eventData?.objavljeno}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={t('edit-event.basic-information.location.select-city')}
                      variant="outlined"
                      className="field-input"
                      helperText={eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : ''}
                    />
                  )}
                />
              ) : (
                <div className="sidebar-field-value">
                  {eventData?.lokacije && eventData.lokacije.length > 0 && (eventData.lokacije[0].grad || eventData.lokacije[0].Grad)
                    ? (eventData.lokacije[0].grad || eventData.lokacije[0].Grad)
                    : t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>
            <div className="sidebar-field">
              <div className="sidebar-field-label">{t('edit-event.basic-information.location.address')}</div>
              {isEditing ? (
                <Autocomplete
                  freeSolo
                  options={addressOptions}
                  getOptionLabel={option => typeof option === 'string' ? option : option.place_name}
                  inputValue={addressInput}
                  onInputChange={handleAddressInputChange}
                  onChange={handleAddressSelect}
                  disabled={!selectedCity || eventData?.objavljeno}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={selectedCity ? `${t('edit-event.basic-information.location.input-street-name')} ${selectedCity}` : t('edit-event.basic-information.location.first-city')}
                      variant="outlined"
                      error={!!addressError}
                      helperText={eventData?.objavljeno ? t('edit-event.basic-information.event-info.published-event-disabled') : (addressError || (selectedCity ? t('edit-event.basic-information.location.recommended-street') : t('edit-event.basic-information.location.disabled-input')))}
                      className="field-input"
                      inputProps={{
                        ...params.inputProps,
                        maxLength: 200,
                        onKeyDown: handleKeyDown
                      }}
                    />
                  )}
                />
              ) : (
                <div className="sidebar-field-value">
                  {eventData?.lokacije && eventData.lokacije.length > 0 && (eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa)
                    ? (eventData.lokacije[0].mapa || eventData.lokacije[0].Mapa)
                    : t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>
            {isEditing && (
              <>
                <Box sx={{ mt: 2, mb: 1 }}>
                  <Typography variant="body2" color="primary">
                  {t('edit-event.basic-information.location.exact-location')}
                  </Typography>
                  {eventData?.objavljeno && (
                    <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>
                      {t('edit-event.basic-information.event-info.published-event-disabled')}
                    </Typography>
                  )}
                  {markerPos && (
                    <Typography variant="body2" color="secondary" sx={{ mt: 1 }}>
                      {addressInput ? `${t('edit-event.basic-information.location.selected-address')}: ${addressInput}` : t('edit-event.basic-information.location.finding-address')}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ height: 300, width: '100%', mt: 1 }}>
                  <MapContainer 
                    key={`${formData.grad}-${formData.adresa}`}
                    center={markerPos ? [markerPos.lat, markerPos.lon] : [44.8125, 20.4692]} 
                    zoom={12} 
                    style={{ height: '100%', width: '100%' }}
                    zoomControl={!eventData?.objavljeno}
                    scrollWheelZoom={!eventData?.objavljeno}
                    dragging={!eventData?.objavljeno}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapAutoCenter lat={markerPos?.lat} lon={markerPos?.lon} />
                    {!eventData?.objavljeno && (
                      <MapClickMarker setMarkerPos={setMarkerPos} onChange={handleInputChange} setAddressInput={setAddressInput} />
                    )}
                    {markerPos && (
                      <Marker position={[markerPos.lat, markerPos.lon]} icon={markerIcon} />
                    )}
                  </MapContainer>
                </Box>
              </>
            )}
          </div>

          {/* Category Card */}
          <div className="sidebar-card category">
            <h3 className="sidebar-card-title">
              <svg className="sidebar-card-icon" fill="currentColor" viewBox="0 0 20 20">
                <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
              </svg>
              {t('edit-event.basic-information.category.category')}
            </h3>
            <div className="sidebar-field">
              {isEditing ? (
                <select
                  className="field-input"
                  value={formData.kategorija}
                  onChange={(e) => handleInputChange('kategorija', e.target.value)}
                >
                  <option value="">{t('edit-event.basic-information.category.pick-category')}</option>
                  {kategorije.map((kategorija) => (
                    <option key={kategorija.value} value={kategorija.value}>
                      {kategorija.display}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="sidebar-field-value">
                  {eventData?.kategorija ? getCategoryDisplayName(eventData.kategorija) : t('edit-event.basic-information.event-info.no-input')}
                </div>
              )}
            </div>
          </div>

          {/* Dobavljači Kategorije Card */}
          <div className="sidebar-card suppliers">
            <h3 className="sidebar-card-title">
              <svg className="sidebar-card-icon" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              </svg>
              {t('edit-event.basic-information.category.suppliers-category')}
            </h3>
            <div className="sidebar-field">
              {isEditing ? (
                <div className="suppliers-edit-container">
                  {/* Prikaz trenutnih kategorija sa mogućnošću uklanjanja */}
                  <div className="current-suppliers">
                    {formData.dobavljaciKategorije.map((kategorija, index) => (
                      <Chip
                        key={index}
                        label={getSupplierCategoryDisplayName(kategorija)}
                        variant="filled"
                        color="primary"
                        size="small"
                        className="supplier-chip"
                        onDelete={() => handleRemoveDobavljacKategorija(kategorija)}
                        deleteIcon={<CloseIcon />}
                      />
                    ))}
                  </div>
                  
                  {/* Dugme za dodavanje novih kategorija */}
                  <div className="add-supplier-section">
                    <select
                      className="field-input"
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddDobavljacKategorija(e.target.value);
                          e.target.value = ''; // Reset select
                        }
                      }}
                      defaultValue=""
                    >
                      <option value="">{t('edit-event.basic-information.category.add-category')}</option>
                      {predefinisaneKategorije
                        .filter(kat => !formData.dobavljaciKategorije.includes(kat.value))
                        .map((kategorija) => (
                          <option key={kategorija.value} value={kategorija.value}>
                            {kategorija.display}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="suppliers-display">
                  {formData.dobavljaciKategorije.length > 0 ? (
                    formData.dobavljaciKategorije.map((kategorija, index) => (
                      <Chip
                        key={index}
                        label={getSupplierCategoryDisplayName(kategorija)}
                        variant="outlined"
                        size="small"
                        className="supplier-chip"
                      />
                    ))
                  ) : (
                    <div className="sidebar-field-value">
                      {t('edit-event.basic-information.category.no-selected-category')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          className="snackbar-alert"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Tooltip za limit karaktera */}
      <Snackbar
        open={showLimitTooltip}
        autoHideDuration={2000}
        onClose={() => setShowLimitTooltip(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert 
          onClose={() => setShowLimitTooltip(false)} 
          severity="info"
          sx={{ width: '100%' }}
        >
          {t('edit-event.basic-information.max-text-input')}
        </Alert>
      </Snackbar>

      {/* Warning Modal za promenu datuma */}
      {showDateChangeWarning && (
        <div className="warning-overlay">
          <div className="warning-modal">
            <h3>⚠️ {t('edit-event.basic-information.changing-date')}</h3>
            <p>{t('edit-event.basic-information.warning-text-1')} <strong>{t('edit-event.basic-information.warning-text-2')}</strong> {t('edit-event.basic-information.warning-text-3')}</p>
            <div className="warning-actions">
              <button 
                className="cancel-button"
                onClick={cancelDateChange}
              >
                {t('edit-event.basic-information.cancel-change')}
              </button>
              <button 
                className="confirm-button"
                onClick={confirmDateChange}
              >
                {t('edit-event.basic-information.confirm-change')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BasicInfoTab; 