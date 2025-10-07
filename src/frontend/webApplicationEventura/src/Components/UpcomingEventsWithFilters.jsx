import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { eventService } from '../services/eventService';
import { FaMapMarkerAlt, FaCalendarAlt, FaRegCalendarCheck, FaChevronUp, FaChevronDown, FaCheck } from 'react-icons/fa';
import { authService } from '../services/authService';
import Modal from 'react-modal';
import ReactDOM from 'react-dom';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { srLatn } from 'date-fns/locale';
import config from '../config.js';



// Helper funkcija za proveru preklapanja perioda - uklonjena jer ne treba ograničenja
function isResourceAvailable(res, from, to) {
  // Uvek vraćamo true - nema ograničenja za prijavu resursa
  return true;
}

// Funkcije za formatiranje datuma
function parseDateString(str) {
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
  
  // Ako je dd/mm/yyyy format
  if (str.includes('/')) {
    const [day, month, year] = str.split('/');
    return new Date(Number(year), Number(month) - 1, Number(day));
  }
  
  return null;
}

function formatDateToString(date) {
  if (!date) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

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
  
  // Ako je dd/mm/yyyy format
  if (str.includes('/')) {
    const [day, month, year] = str.split('/');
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

const UpcomingEventsWithFilters = ({ userId, onApplied, appliedEventIds = [] }) => {
  const { t } = useTranslation();
  
  // Funkcija za prevod tipova resursa
  const translateResourceType = (type) => {
    const translations = {
      'Audio': t('supplier-categories.audio'),
      'Smeštaj': t('supplier-categories.accommodation'),
      'Oprema': t('supplier-categories.equipment'),
      'Drugo': t('supplier-categories.other'),
      'Ketering': t('supplier-categories.catering'),
      'Foto/Video': t('supplier-categories.photo_video'),
      'Zabava': t('supplier-categories.entertainment'),
      'Obezbeđenje': t('supplier-categories.security'),
      'Osvetljenje': t('supplier-categories.lighting')
    };
    return translations[type] || type; // Vrati prevod ili originalni tip ako nema prevoda
  };
  
  const periodOptions = [
    { label: t('upcoming_events.period_options.7_days'), value: 7 },
    { label: t('upcoming_events.period_options.15_days'), value: 15 },
    { label: t('upcoming_events.period_options.month'), value: 30 },
    { label: t('upcoming_events.period_options.select_all'), value: 'all' },
  ];
  
  const [cities, setCities] = useState([]);
  const [resources, setResources] = useState([]);
  const [selectedCities, setSelectedCities] = useState([]);
  const [selectedResources, setSelectedResources] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(''); // Novo polje za lokaciju
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState(''); // Dodato za pretragu
  const [selectedDays, setSelectedDays] = useState({}); // { [eventId]: [danIdx, ...] }
  const [applyingEventId, setApplyingEventId] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState({}); // { [eventId]: bool }
  const dropdownRefs = useRef({});
  const dropdownPortalRefs = useRef({});
  const [selectedDate, setSelectedDate] = useState(''); // Dodato za filter po datumu
  const [userResources, setUserResources] = useState([]); // Dodato za popup
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [resourceModalData, setResourceModalData] = useState({ event: null, dani: null, danIdxs: null });
  const [selectedResourceIds, setSelectedResourceIds] = useState([]);
  const [resourceModalLoading, setResourceModalLoading] = useState(false);
  const [resourceModalError, setResourceModalError] = useState('');
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Resetuje sve filtere
  const resetFilters = () => {
    setSelectedCities([]);
    setSelectedResources([]);
    setSelectedLocation('');
    setSelectedDate('');
  };

  // Uklanja outline sa dugmeta na klik
  const removeOutline = e => e.currentTarget.style.outline = 'none';

  // Handle window resize for responsive layout
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!userId) return; // Ne pokušavaj dok nema userId
    const fetchFilters = async () => {
      try {
        // Učitaj sve događaje da dobiješ gradove i tipove resursa
        const allEvents = await eventService.getAllEvents();
        const publishedEvents = allEvents.filter(ev => ev.Objavljeno === true || ev.objavljeno === true);
        
        // Ekstraktuj gradove iz događaja
        const citiesFromEvents = Array.from(new Set(
          publishedEvents.flatMap(ev => 
            (ev.Lokacije || ev.lokacije || [])
              .map(lok => lok.Grad || lok.grad)
              .filter(Boolean)
          )
        ));
        setCities(citiesFromEvents);
        
        // Ekstraktuj tipove resursa iz događaja - koristi dobavljaciKategorije
        const resourceTypesFromEvents = Array.from(new Set(
          publishedEvents.flatMap(ev => 
            ev.dobavljaciKategorije || ev.DobavljaciKategorije || []
          )
        ));
        setResources(resourceTypesFromEvents);
        
      } catch (e) {
        setError(t('upcoming_events.errors.load_filters') + ': ' + e);
        console.error(t('upcoming_events.errors.load_filters'), e, userId);
      }
    };
    fetchFilters();
  }, [userId]);

  useEffect(() => {
    // Uvek učitaj sve događaje i koristi frontend filtriranje
    fetchAllEvents();
  }, [selectedCities, selectedResources, selectedLocation, selectedDate]);

  // Funkcija za proveru da li se datum nalazi u opsegu događaja
  const isDateInEventRange = (event, selectedDate) => {
    if (!selectedDate || !event) return true;
    const dani = event.Dani || event.dani || [];
    if (dani.length === 0) return true;
    
    // Konvertuj selectedDate iz dd.mm.yyyy u Date objekat
    let selectedDateObj;
    if (selectedDate.includes('.')) {
      const [day, month, year] = selectedDate.split('.');
      selectedDateObj = new Date(Number(year), Number(month) - 1, Number(day));
    } else {
      selectedDateObj = parseDate(selectedDate);
    }
    
    if (!selectedDateObj || isNaN(selectedDateObj.getTime())) return true;
    
    // Proveri da li selectedDate tačno odgovara bilo kom danu događaja
    for (const dan of dani) {
      const datum = dan.Datum || dan.datum;
      if (!datum) continue;
      const danDate = new Date(datum);
      if (
        danDate.getDate() === selectedDateObj.getDate() &&
        danDate.getMonth() === selectedDateObj.getMonth() &&
        danDate.getFullYear() === selectedDateObj.getFullYear()
      ) {
        return true;
      }
    }
    
    // Ako nije tačan match, proveri da li se datum nalazi u opsegu događaja
    const eventDates = dani.map(dan => new Date(dan.Datum || dan.datum)).filter(date => !isNaN(date.getTime()));
    if (eventDates.length === 0) return true;
    
    const eventStartDate = new Date(Math.min(...eventDates));
    const eventEndDate = new Date(Math.max(...eventDates));
    
    // Poredi samo dan, mesec, godinu (ignoriši vreme)
    const selected = new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), selectedDateObj.getDate());
    const start = new Date(eventStartDate.getFullYear(), eventStartDate.getMonth(), eventStartDate.getDate());
    const end = new Date(eventEndDate.getFullYear(), eventEndDate.getMonth(), eventEndDate.getDate());
    
    return selected >= start && selected <= end;
  };

  const fetchAllEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const allEvents = await eventService.getAllEvents();
      setEvents(allEvents);
    } catch (e) {
              setError(t('upcoming_events.errors.load_all_events'));
    } finally {
      setLoading(false);
    }
  };


  // Učitaj sve resurse korisnika za popup
  useEffect(() => {
    if (!userId) return;
    const fetchUserResources = async () => {
      try {
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const id = payload?.id || payload?.userId;
        const res = await fetch(`${config.API_BASE_URL}/User/${id}`);
        if (!res.ok) return;
        const user = await res.json();
        setUserResources(user.kreiraniResursi || []);
      } catch {}
    };
    fetchUserResources();
  }, [userId]);

  // Funkcija za dohvatanje resursa korisnika
  const fetchUserResources = async () => {
    try {
      const token = authService.getToken();
      const payload = authService.decodeToken(token);
      const id = payload?.id || payload?.userId;
              const res = await fetch(`${config.BACKEND_BASE_URL}/api/User/${id}`);
      if (!res.ok) return;
      const user = await res.json();
      setUserResources(user.kreiraniResursi || []);
    } catch (error) {
              console.error(t('upcoming_events.errors.fetch_user_resources'), error);
    }
  };

  // Funkcija za otvaranje modala
  const openResourceModal = async (event, dani = null, danIdxs = null) => {
    // Dohvati ažurirane podatke o događaju pre otvaranja modala
    let updatedEvent = event;
    if (event.Id || event.id) {
      try {
        const eventRes = await fetch(`${config.BACKEND_BASE_URL}/api/Event/${event.Id || event.id}`);
        if (eventRes.ok) {
          updatedEvent = await eventRes.json();
        }
      } catch (error) {
        console.error(t('upcoming_events.errors.fetch_updated_event'), error);
      }
    }
    
    setResourceModalData({ event: updatedEvent, dani: updatedEvent.Dani || updatedEvent.dani, danIdxs });
    setSelectedResourceIds([]);
    setResourceModalError('');
    
    // Dohvati ažurirane resurse korisnika
    await fetchUserResources();
    
    // Dodaj debug logove za filtriranje resursa
    if (userResources && userResources.length > 0) {
      userResources.forEach((res, index) => {
      });
    }
    
    setResourceModalOpen(true);
  };

  // Funkcija za potvrdu izbora resursa
  const handleResourceModalConfirm = async () => {
    if (selectedResourceIds.length === 0) {
              setResourceModalError(t('upcoming_events.resource_selection.select_at_least_one'));
      return;
    }
    setResourceModalLoading(true);
    setResourceModalError('');
    try {
      // Odredi period rezervacije
      let from, to;
      if (resourceModalData.dani && resourceModalData.danIdxs) {
        // Prijava na dane
        const izabraniDani = resourceModalData.danIdxs.map(idx => resourceModalData.dani[idx]);
        from = new Date(Math.min(...izabraniDani.map(d => new Date(d.Datum || d.datum))));
        to = new Date(Math.max(...izabraniDani.map(d => new Date(d.Datum || d.datum))));
      } else {
        // Prijava na ceo event
        const dani = resourceModalData.event.Dani || resourceModalData.event.dani || [];
        from = dani.length > 0 ? new Date(dani[0].Datum || dani[0].datum) : new Date();
        to = dani.length > 0 ? new Date(dani[dani.length - 1].Datum || dani[dani.length - 1].datum) : new Date();
      }
      
      const token = authService.getToken();
      const payload = authService.decodeToken(token);
      const userId = payload?.id || payload?.userId;
      
      // Dohvati trenutnog korisnika da dobiješ podatke o resursima
              const userRes = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}`);
              if (!userRes.ok) throw new Error(t('upcoming_events.errors.fetch_user'));
      const user = await userRes.json();
      
      // Pripremi izabrane resurse sa ažuriranim datumima
      const selectedResources = user.kreiraniResursi
        .filter(res => selectedResourceIds.includes(res.id || res.Id))
        .map(res => ({
          ...res,
          dostupnost: false,
          datumOd: from.toISOString(),
          datumDo: to.toISOString()
        }));
      
      // Ažuriraj resurse u bazi podataka - samo one koji pripadaju korisniku
      for (const resourceId of selectedResourceIds) {
        try {
          // Proveri da li resurs pripada korisniku
          const resource = user.kreiraniResursi.find(r => (r.id || r.Id) === resourceId);
          if (!resource) {
            console.warn(`Resurs ${resourceId} ne pripada korisniku ${userId}`);
            continue;
          }
          
          // Uklonjen PATCH zahtev - ne treba da se ažuriraju resursi
        } catch (error) {
          console.error(`${t('upcoming_events.errors.update_resource')} ${resourceId}:`, error);
          // Nastavi sa ostalim resursima
        }
      }
      
      setResourceModalOpen(false);
      setSelectedResourceIds([]);
      setResourceModalData({ event: null, dani: null, danIdxs: null });
              setToast({ show: true, message: t('upcoming_events.success.event_applied'), type: 'success' });
      setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
      
      // Pozovi postojeće endpointe sa selectedResources
      if (resourceModalData.dani && resourceModalData.danIdxs) {
        // Nastavi prijavu na dane
        await handleMultiDayApplyContinue(resourceModalData.event, resourceModalData.danIdxs, selectedResources);
      } else {
        // Nastavi prijavu na ceo event
        await handleApplyContinue(resourceModalData.event, selectedResources);
      }
      
      // Ažuriraj resurse u modal-u
      await fetchUserResources();
      
      // Ažuriraj podatke u parent komponenti
      if (onApplied) {
        onApplied();
      }
      
    } catch (e) {
              setResourceModalError(t('upcoming_events.errors.resource_reservation'));
        console.error(t('upcoming_events.errors.resource_reservation'), e);
    } finally {
      setResourceModalLoading(false);
    }
  };

  // Prava prijava na event (poziva se tek nakon izbora resursa)
  const handleApplyContinue = async (event, selectedResources = null) => {
    setError('');
    setSuccess('');
    try {
      const requestBody = selectedResources ? { selectedResources } : null;
              const response = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}/prijavi-na-dogadjaj/${event.Id || event.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody ? JSON.stringify(requestBody) : undefined
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.message || t('upcoming_events.errors.apply_event'));
      } else {
        // Nakon uspešne prijave, pozovi applyResourceToEvent za svaki resurs
        if (selectedResources && selectedResources.length > 0) {
          // Za jednodnevni događaj, prijaviš sve resurse na dan 0 (prvi dan)
          const dayIndexes = [0];
          for (const resource of selectedResources) {
            try {
              const resourceId = resource.id || resource.Id;
              await eventService.applyResourceToEvent(event.Id || event.id, resourceId, dayIndexes);
            } catch (resourceError) {
              console.error('Greška pri prijavi resursa:', resourceError);
            }
          }
        }
        
        setSuccess(t('upcoming_events.success.event_applied'));
        // Ako je događaj jednodnevni (nema više dana), ukloni ga iz liste
        setEvents(prev => prev.filter(ev => (ev.Id || ev.id) !== (event.Id || event.id)));
        if (onApplied) onApplied();
        fetchAllEvents();
      }
    } catch (e) {
              setError(t('upcoming_events.errors.apply_event'));
    }
  };

  // Prava prijava na više dana (poziva se tek nakon izbora resursa)
  const handleMultiDayApplyContinue = async (event, danIdxs, selectedResources = null) => {
    setApplyingEventId(event.Id || event.id);
    setError('');
    setSuccess('');
    try {
      let prijavljeniDani = [];
      const requestBody = selectedResources ? { selectedResources } : null;
      
      for (const danIdx of danIdxs) {
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}/prijavi-na-dan/${event.Id || event.id}/${danIdx}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody ? JSON.stringify(requestBody) : undefined
        });
        if (!response.ok) {
          const data = await response.json();
          setError(data.message || t('upcoming_events.errors.apply_event_day'));
          setApplyingEventId(null);
          return;
        } else {
          prijavljeniDani.push(danIdx);
        }
      }
      
      // Nakon uspešne prijave na dane, pozovi applyResourceToEvent za svaki resurs
      if (selectedResources && selectedResources.length > 0) {
        for (const resource of selectedResources) {
          try {
            const resourceId = resource.id || resource.Id;
            await eventService.applyResourceToEvent(event.Id || event.id, resourceId, danIdxs);
          } catch (resourceError) {
            console.error('Greška pri prijavi resursa na dane:', resourceError);
          }
        }
      }
      
      setSuccess('Uspešno ste se prijavili na izabrane dane!');
      // Samo resetuj selektovane dane, NE uklanjaj event iz liste
      setSelectedDays(prev => ({ ...prev, [event.Id || event.id]: [] }));
      if (onApplied) onApplied();
    } catch (e) {
              setError(t('upcoming_events.errors.apply_event_days'));
    } finally {
      setApplyingEventId(null);
    }
  };

  // Izmenjeni handleri za prijavu
  const handleApply = (eventId) => {
    const event = events.find(ev => (ev.Id || ev.id) === eventId);
    openResourceModal(event);
  };

  const handleMultiDayApply = (eventId, dani) => {
    const event = events.find(ev => (ev.Id || ev.id) === eventId);
    const danIdxs = selectedDays[eventId] || [];
    openResourceModal(event, dani, danIdxs);
  };

  // Funkcija za selektovanje dana
  const handleDaySelect = (eventId, danIdx) => {
    setSelectedDays(prev => {
      const prevSelected = prev[eventId] || [];
      if (prevSelected.includes(danIdx)) {
        // Deselect
        return { ...prev, [eventId]: prevSelected.filter(idx => idx !== danIdx) };
      } else {
        // Select
        return { ...prev, [eventId]: [...prevSelected, danIdx] };
      }
    });
  };

  // Dodaj useEffect za zatvaranje dropdowna klikom van njega
  useEffect(() => {
    function handleClickOutside(event) {
      Object.keys(dropdownRefs.current).forEach(eventId => {
        const buttonRef = dropdownRefs.current[eventId];
        const portalRef = dropdownPortalRefs.current[eventId];
        if (
          buttonRef &&
          !buttonRef.contains(event.target) &&
          (!portalRef || !portalRef.contains(event.target))
        ) {
          setDropdownOpen(prev => ({ ...prev, [eventId]: false }));
        }
      });
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Pronađeni događaji nakon filtera i pretrage
  const prikazaniDogadjaji = events
    .filter(ev => (ev.Objavljeno === true || ev.objavljeno === true))
    .filter(ev => {
      const naziv = (ev.Naziv || ev.naziv || '').toLowerCase();
      return naziv.includes(searchTerm.toLowerCase());
    })
    // Filter po gradu - prikaži događaje koji se održavaju u selektovanim gradovima
    .filter(ev => {
      if (selectedCities.length === 0) return true;
      const lokacije = ev.Lokacije || ev.lokacije || [];
      const gradovi = lokacije.map(lok => lok.Grad || lok.grad).filter(Boolean);
      const matches = selectedCities.some(selectedCity => 
        gradovi.some(grad => grad.toLowerCase() === selectedCity.toLowerCase())
      );
      return matches;
    })
    // Filter po kategoriji resursa - prikaži događaje koji traže selektovane tipove resursa
    .filter(ev => {
      if (selectedResources.length === 0) return true;
      const tipoviResursa = ev.dobavljaciKategorije || ev.DobavljaciKategorije || [];
      const matches = selectedResources.some(selectedResource => 
        tipoviResursa.some(tip => tip.toLowerCase() === selectedResource.toLowerCase())
      );
      return matches;
    })
    // Filter po datumu - prikaži događaje čiji period sadrži selektovani datum
    .filter(ev => {
      const matches = isDateInEventRange(ev, selectedDate);
      return matches;
    })
    // Prikazi evente:
    // - ako ima više od jednog dana, samo ako postoji bar jedan dan na koji korisnik NIJE prijavljen
    // - ako nema dane ili ima samo jedan dan, samo ako korisnik NIJE prijavljen na ceo event
    .filter(ev => {
      const dani = ev.Dani || ev.dani || [];
      if (dani.length > 1) {
        return dani.some(dan => !(dan.PrijavljeniDobavljaci && dan.PrijavljeniDobavljaci.includes(userId)));
      }
      return !(appliedEventIds && appliedEventIds.includes(ev.Id || ev.id));
    });

  return (
    <div className="events-filters-wrapper" style={{ 
      display: 'flex', 
      flexDirection: windowWidth <= 900 ? 'column' : 'row',
      gap: windowWidth <= 900 ? 20 : 32 
    }}>
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: 32,
          left: '50%',
          transform: 'translateX(-50%)',
          background: toast.type === 'success' ? '#d1fae5' : '#fee2e2',
          color: toast.type === 'success' ? '#065f46' : '#991b1b',
          borderRadius: 8,
          padding: '12px 28px',
          fontWeight: 600,
          fontSize: 16,
          boxShadow: '0 2px 12px #0001',
          zIndex: 99999
        }}>
          {toast.message}
        </div>
      )}
      {/* Responsive filteri */}
      <div style={{ 
        minWidth: windowWidth <= 900 ? 'auto' : 250, 
        width: windowWidth <= 900 ? '100%' : 'auto',
        borderRight: windowWidth <= 900 ? 'none' : '1px solid #eee', 
        borderBottom: windowWidth <= 900 ? '2px solid #e5e7eb' : 'none',
        paddingRight: windowWidth <= 900 ? 0 : 24, 
        paddingBottom: windowWidth <= 900 ? 20 : 0,
        position: windowWidth <= 900 ? 'static' : 'sticky', 
        top: windowWidth <= 900 ? 'auto' : 32, 
        alignSelf: windowWidth <= 900 ? 'stretch' : 'flex-start', 
        background: windowWidth <= 900 ? '#f9fafb' : '#fff', 
        zIndex: 2, 
        borderImage: windowWidth <= 900 ? 'none' : 'linear-gradient(to bottom, #6c3ad7, #ede6ff) 1', 
        borderRightWidth: windowWidth <= 900 ? 0 : 3,
        borderRadius: windowWidth <= 900 ? 8 : 0,
        padding: windowWidth <= 900 ? 16 : 0
      }}>
        <button
          onClick={resetFilters}
          style={{
            background: '#f6f2ff',
            color: '#6c3ad7',
            border: 'none',
            borderRadius: 8,
            padding: '8px 18px',
            fontWeight: 600,
            fontSize: '1em',
            marginBottom: 18,
            cursor: 'pointer',
            boxShadow: '0 1px 4px rgba(108,58,215,0.06)',
            transition: 'background 0.18s, color 0.18s',
            outline: 'none',
          }}
          onMouseOver={e => e.currentTarget.style.background = '#ede6ff'}
          onMouseOut={e => e.currentTarget.style.background = '#f6f2ff'}
          onFocus={removeOutline}
          onBlur={removeOutline}
        >
          {t('upcoming_events.filters.clear_all')}
        </button>
        <h3>{t('upcoming_events.filters.title')}</h3>
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontWeight: 'bold' }}>{t('upcoming_events.filters.city')}</label>
          <MultiSelectDropdown
            options={cities}
            selected={selectedCities}
            onChange={setSelectedCities}
            placeholder={t('upcoming_events.resource_selection.select_cities')}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontWeight: 'bold' }}>{t('upcoming_events.resource_selection.resource_category')}</label>
          <MultiSelectDropdown
            options={resources}
            selected={selectedResources}
            onChange={setSelectedResources}
            placeholder={t('upcoming_events.resource_selection.select_resources')}
            translateFn={translateResourceType}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontWeight: 'bold' }}>{t('upcoming_events.filters.event_date')}</label>
          <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
            <DatePicker
              value={parseDate(selectedDate)}
              onChange={date => setSelectedDate(date ? formatDateToString(date) : '')}
              format="dd.MM.yyyy"
              slotProps={{ 
                textField: { 
                  style: {
                    width: '100%',
                    marginTop: 6
                  },
                  placeholder: 'dd.mm.yyyy'
                }
              }}
              clearable
            />
          </LocalizationProvider>
        </div>
      </div>
      {/* Lista događaja */}
      <div style={{ 
        flex: windowWidth <= 900 ? 'none' : 1, 
        width: windowWidth <= 900 ? '100%' : 'auto',
        paddingLeft: windowWidth <= 900 ? 0 : 24, 
        paddingTop: 0, 
        marginTop: 0, 
        overflow: 'visible',
        background: windowWidth <= 900 ? '#fff' : 'transparent',
        borderRadius: windowWidth <= 900 ? 8 : 0,
        padding: windowWidth <= 900 ? 16 : 0,
        boxShadow: windowWidth <= 900 ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
      }}>
        {/* SEARCH INPUT */}
        <input
          type="text"
                      placeholder={t('upcoming_events.filters.search_placeholder')}
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px',
            marginBottom: 18,
            borderRadius: 8,
            border: '1px solid #d1d5db',
            fontSize: '1em',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        {!loading && (
          <div style={{fontWeight: 600, color: '#6c3ad7', marginBottom: 12, fontSize: '1.08em'}}>
            {t('upcoming_events.filters.events_found').replace('{count}', prikazaniDogadjaji.length)}
          </div>
        )}
        {error && <div style={{ color: 'red' }}>{error}</div>}
        {success && <div style={{ color: 'green' }}>{success}</div>}
        {loading ? (
          <div>{t('upcoming_events.loading')}</div>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {prikazaniDogadjaji.length === 0 && (
              <li style={{textAlign: 'center', color: '#aaa', fontSize: '1.1em', padding: '2rem 0'}}>
                <span style={{fontSize: '2em'}}>😔</span><br/>
                {t('upcoming_events.filters.no_events')}
              </li>
            )}
            {prikazaniDogadjaji
              .map((ev, idx) => {
                // Fallback za naziv
                const naziv = ev.Naziv || ev.naziv || t('upcoming_events.event_card.no_title');
                // Fallback za lokacije
                const lokacije = ev.Lokacije || ev.lokacije || [];
                const grad = (lokacije.length > 0 && (lokacije[0].Grad || lokacije[0].grad)) ? (lokacije[0].Grad || lokacije[0].grad) : t('upcoming_events.event_card.location_na');
                // Fallback za dane
                const dani = ev.Dani || ev.dani || [];
                const datumPocetkaObj = dani.length > 0 && (dani[0].Datum || dani[0].datum) ? new Date(dani[0].Datum || dani[0].datum) : null;
                const datumZavrsetkaObj = dani.length > 1 && (dani[dani.length - 1].Datum || dani[dani.length - 1].datum) ? new Date(dani[dani.length - 1].Datum || dani[dani.length - 1].datum) : datumPocetkaObj;
                const datumPocetka = datumPocetkaObj ? datumPocetkaObj.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric' }) : t('upcoming_events.event_card.date_na');
                const datumZavrsetka = datumZavrsetkaObj ? datumZavrsetkaObj.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric' }) : datumPocetka;
                
                // Nova logika za prijavu po danima
                return (
                  <li key={ev.Id || ev.id} className="event-card event-card-animate" style={{animationDelay: `${idx * 60}ms`, overflow: 'visible'}}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1em', marginBottom: 8 }}>{naziv}</div>
                      <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FaMapMarkerAlt style={{ color: '#222' }} />
                        {grad}
                      </div>
                      <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FaCalendarAlt style={{ color: '#222' }} /> {datumPocetka}
                      </div>
                      <div style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FaRegCalendarCheck style={{ color: '#222' }} /> {datumZavrsetka}
                      </div>
                    </div>
                    {dani.length <= 1 ? (
                      <button
                        className="apply"
                        disabled={appliedEventIds.includes(ev.Id || ev.id)}
                        onClick={() => handleApply(ev.Id || ev.id)}
                        style={{ alignSelf: 'flex-end' }}
                      >
                        {appliedEventIds.includes(ev.Id || ev.id) ? t('upcoming_events.event_card.applied') : t('upcoming_events.event_card.apply')}
                      </button>
                    ) : (
                      <div style={{marginTop: 10}}>
                        <div style={{fontWeight: 500, marginBottom: 4}}>{t('upcoming_events.filters.select_event_day')}</div>
                        <div style={{position: 'relative', marginBottom: 8}} ref={el => dropdownRefs.current[ev.Id || ev.id] = el}>
                          <button
                            type="button"
                            className="filter-dropdown"
                            style={{
                              minWidth: 200,
                              textAlign: 'left',
                              padding: '12px 16px',
                              borderRadius: 12,
                              border: '1.5px solid #a78bfa',
                              background: '#f8f7ff',
                              cursor: 'pointer',
                              fontWeight: 600,
                              fontSize: '1.08em',
                              boxShadow: dropdownOpen[ev.Id || ev.id] ? '0 4px 16px rgba(108,58,215,0.10)' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              transition: 'box-shadow 0.18s, border 0.18s',
                            }}
                            onClick={() => setDropdownOpen(prev => ({ ...prev, [ev.Id || ev.id]: !prev[ev.Id || ev.id] }))}
                          >
                            <span style={{color: (selectedDays[ev.Id || ev.id] && selectedDays[ev.Id || ev.id].length > 0) ? '#6c3ad7' : '#888'}}>
                              {(selectedDays[ev.Id || ev.id] && selectedDays[ev.Id || ev.id].length > 0)
                                ? (() => {
                                    const izabrani = selectedDays[ev.Id || ev.id];
                                    const datumObj = new Date(dani[izabrani[0]].Datum || dani[izabrani[0]].datum);
                                    const prikaz = datumObj.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric' });
                                    return izabrani.length === 1 ? prikaz : `${prikaz} ...`;
                                  })()
                                : t('upcoming_events.filters.select_event_day_placeholder')}
                            </span>
                            {dropdownOpen[ev.Id || ev.id] ? <FaChevronUp style={{marginLeft: 8, color: '#6c3ad7'}} /> : <FaChevronDown style={{marginLeft: 8, color: '#6c3ad7'}} />}
                          </button>
                          {dropdownOpen[ev.Id || ev.id] && (() => {
                            // Pronađi referencu na parent dugme
                            const ref = dropdownRefs.current[ev.Id || ev.id];
                            let dropdownStyle = {
                              position: 'absolute',
                              zIndex: 3000,
                              background: '#fff',
                              borderRadius: 16,
                              boxShadow: '0 8px 32px rgba(108,58,215,0.13)',
                              padding: 10,
                              minWidth: 220,
                              border: '1.5px solid #a78bfa',
                              maxHeight: '250px',
                              overflowY: 'auto',
                              marginTop: 2
                            };
                            if (ref) {
                              const rect = ref.getBoundingClientRect();
                              dropdownStyle = {
                                ...dropdownStyle,
                                top: rect.bottom + window.scrollY,
                                left: rect.left + window.scrollX
                              };
                            }
                            // NOVO: filtriraj dane na koje korisnik NIJE prijavljen
                            const nePrijavljeniDani = dani.filter((dan) => !(dan.PrijavljeniDobavljaci && dan.PrijavljeniDobavljaci.includes(userId)));
                            if (nePrijavljeniDani.length === 0) {
                              return (
                                <div style={dropdownStyle} ref={el => (dropdownPortalRefs.current[ev.Id || ev.id] = el)}>
                                  <div style={{color:'#888', padding:8}}>Prijavljeni ste na sve dane.</div>
                                </div>
                              );
                            }
                            return ReactDOM.createPortal(
                              <div style={dropdownStyle} ref={el => (dropdownPortalRefs.current[ev.Id || ev.id] = el)}>
                                {nePrijavljeniDani.map((dan, danIdx) => {
                                  // Pravi danIdx iz originalnog niza
                                  const originalIdx = dani.findIndex(d => d === dan);
                                  const datumObj = new Date(dan.Datum || dan.datum);
                                  const datum = datumObj.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric' });
                                  const checked = (selectedDays[ev.Id || ev.id] || []).includes(originalIdx);
                                  return (
                                    <label key={originalIdx} style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      marginBottom: 6,
                                      padding: '8px 10px',
                                      borderRadius: 8,
                                      background: checked ? '#ede6ff' : 'transparent',
                                      color: '#222',
                                      fontWeight: checked ? 700 : 500,
                                      cursor: 'pointer',
                                      border: checked ? '1.5px solid #6c3ad7' : '1.5px solid transparent',
                                      boxShadow: checked ? '0 2px 8px rgba(108,58,215,0.07)' : 'none',
                                      transition: 'background 0.18s, border 0.18s',
                                      position: 'relative',
                                    }}>
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleDaySelect(ev.Id || ev.id, originalIdx)}
                                        style={{ accentColor: '#6c3ad7', width: 18, height: 18, marginRight: 6 }}
                                      />
                                      <span>{datum}</span>
                                      {checked && <FaCheck style={{color: '#6c3ad7', marginLeft: 'auto', fontSize: 16}} />}
                                    </label>
                                  );
                                })}
                              </div>,
                              document.body
                            );
                          })()}
                        </div>
                        {(() => {
                          // Prikazi dugme za prijavu samo ako ima dana na koje korisnik NIJE prijavljen
                          const nePrijavljeniDani = dani.filter((dan) => !(dan.PrijavljeniDobavljaci && dan.PrijavljeniDobavljaci.includes(userId)));
                          if (nePrijavljeniDani.length === 0) return null;
                          return (
                            <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
                              <button
                                className="apply"
                                style={{marginTop: 4, padding: '6px 18px', fontWeight: 600, alignSelf: 'flex-end'}}
                                disabled={applyingEventId === (ev.Id || ev.id) || !(selectedDays[ev.Id || ev.id] && selectedDays[ev.Id || ev.id].length > 0)}
                                onClick={() => handleMultiDayApply(ev.Id || ev.id, dani)}
                              >
                                {applyingEventId === (ev.Id || ev.id) ? t('upcoming_events.event_card.applying') : t('upcoming_events.event_card.apply')}
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </li>
                );
              })}
          </ul>
        )}
      </div>
      <Modal
        isOpen={resourceModalOpen}
        onRequestClose={() => setResourceModalOpen(false)}
        contentLabel={t('upcoming_events.resource_selection.select_resources_title')}
        ariaHideApp={true}
        style={{
          overlay: { 
            backgroundColor: 'rgba(0,0,0,0.6)', 
            zIndex: 9999,
            backdropFilter: 'blur(2px)'
          },
          content: {
            maxWidth: 480,
            maxHeight: 640,
            width: '95%',
            margin: 'auto',
            borderRadius: 12,
            padding: 0,
            zIndex: 10000,
            color: "#1a1a1a",
            border: 'none',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            background: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }
        }}
      >
        <div style={{
          background: '#665EFF',
          padding: '24px 32px',
          borderRadius: '12px 12px 0 0',
          position: 'relative'
        }}>
          <h2
            style={{
              margin: 0,
              color: '#ffffff',
              fontSize: '20px',
              fontWeight: '600',
              textAlign: 'center',
              letterSpacing: '0.5px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%'
            }}
          >
            {t('upcoming_events.resource_selection.select_resources_title')}
          </h2>
        </div>
        <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
          {userResources.length === 0 ? (
            <div style={{ color: '#888' }}>{t('upcoming_events.resource_selection.no_available_resources')}</div>
          ) : (
            userResources.filter(res => {
              // Proveri da li je resurs već prijavljen za izabrane dane
              if (resourceModalData.dani && resourceModalData.danIdxs) {
                const izabraniDani = resourceModalData.danIdxs.map(idx => resourceModalData.dani[idx]);
                const userId = authService.decodeToken(authService.getToken())?.id || authService.decodeToken(authService.getToken())?.userId;
                
                // Proveri da li je resurs već prijavljen za bilo koji od izabranih dana
                const vecPrijavljen = izabraniDani.some(dan => {
                  const prijavljeniResursi = dan.PrijavljeniResursi || dan.prijavljeniResursi;
                  if (prijavljeniResursi) {
                    const isPrijavljen = prijavljeniResursi.some(pr => {
                      const resourceId = pr.ResourceId || pr.resourceId;
                      const supplierId = pr.SupplierId || pr.supplierId;
                      const matches = resourceId === (res.id || res.Id) && supplierId === userId;
                      if (matches) {
                      }
                      return matches;
                    });
                    return isPrijavljen;
                  }
                  return false;
                });
                
                if (vecPrijavljen) {
                  return false; // Ne prikazuj već prijavljene resurse
                }
              }
              
              // Svi ostali resursi su dostupni
              return true;
            }).map(res => {
              // Proveri da li je resurs već prijavljen
              const vecPrijavljen = resourceModalData.dani && resourceModalData.danIdxs ? (() => {
                const izabraniDani = resourceModalData.danIdxs.map(idx => resourceModalData.dani[idx]);
                const userId = authService.decodeToken(authService.getToken())?.id || authService.decodeToken(authService.getToken())?.userId;
                
                return izabraniDani.some(dan => {
                  const prijavljeniResursi = dan.PrijavljeniResursi || dan.prijavljeniResursi;
                  if (prijavljeniResursi) {
                    return prijavljeniResursi.some(pr => {
                      const resourceId = pr.ResourceId || pr.resourceId;
                      const supplierId = pr.SupplierId || pr.supplierId;
                      return resourceId === (res.id || res.Id) && supplierId === userId;
                    });
                  }
                  return false;
                });
              })() : false;

              return (
                <label 
                  key={res.id || res.Id} 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 8, 
                    marginBottom: 6, 
                    cursor: vecPrijavljen ? 'not-allowed' : 'pointer',
                    opacity: vecPrijavljen ? 0.6 : 1
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedResourceIds.includes(res.id || res.Id)}
                    disabled={vecPrijavljen}
                    onChange={() => {
                      if (vecPrijavljen) return; // Ne dozvoli promenu ako je već prijavljen
                      const id = res.id || res.Id;
                      setSelectedResourceIds(selectedResourceIds.includes(id)
                        ? selectedResourceIds.filter(rid => rid !== id)
                        : [...selectedResourceIds, id]);
                    }}
                  />
                  <span style={{ color: vecPrijavljen ? '#888' : 'inherit' }}>
                    {res.naziv || res.Naziv}
                    {vecPrijavljen && <span style={{ color: '#666', fontSize: '0.9em', marginLeft: 8 }}>{t('upcoming_events.resource_selection.already_applied')}</span>}
                  </span>
                </label>
              );
            })
          )}
          {resourceModalError && <div style={{ color: 'red', fontSize: 14 }}>{resourceModalError}</div>}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginTop: 'auto', paddingTop: 24, borderTop: '1px solid #e5e7eb' }}>
            <button 
              onClick={() => setResourceModalOpen(false)} 
              disabled={resourceModalLoading} 
              style={{ 
                padding: '12px 24px', 
                borderRadius: '8px', 
                border: '1px solid #d1d5db', 
                background: '#ffffff', 
                color: "#6b7280",
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                flex: 1,
                outline: 'none'
              }}
              onMouseOver={e => e.currentTarget.style.background = '#f9fafb'}
              onMouseOut={e => e.currentTarget.style.background = '#ffffff'}
              onFocus={e => e.target.style.outline = 'none'}
              onBlur={e => e.target.style.outline = 'none'}
            >
              {t('upcoming_events.resource_selection.cancel')}
            </button>
            <button 
              onClick={handleResourceModalConfirm} 
              disabled={resourceModalLoading} 
              style={{ 
                padding: '12px 24px', 
                borderRadius: '8px', 
                border: 'none', 
                background: '#665EFF', 
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: '500',
                cursor: resourceModalLoading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                flex: 1,
                opacity: resourceModalLoading ? 0.6 : 1,
                outline: 'none'
              }}
              onMouseOver={e => {
                if (!resourceModalLoading) {
                  e.currentTarget.style.background = '#5a4fd9';
                }
              }}
              onMouseOut={e => {
                if (!resourceModalLoading) {
                  e.currentTarget.style.background = '#665EFF';
                }
              }}
              onFocus={e => e.target.style.outline = 'none'}
              onBlur={e => e.target.style.outline = 'none'}
            >
              {resourceModalLoading ? t('upcoming_events.resource_selection.reserving') : t('upcoming_events.resource_selection.confirm')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// MultiSelectDropdown komponenta
function MultiSelectDropdown({ options, selected, onChange, placeholder, translateFn }) {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef();

  React.useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function toggleOption(opt) {
    if (selected.includes(opt)) {
      onChange(selected.filter(o => o !== opt));
    } else {
      onChange([...selected, opt]);
    }
  }

  return (
    <div className="filter-dropdown-wrapper" ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="filter-dropdown" onClick={() => setOpen(o => !o)} style={{ minWidth: 180, textAlign: 'left' }}>
        {selected.length === 0 ? placeholder : selected.map(opt => translateFn ? translateFn(opt) : opt).join(', ')}
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '110%', left: 0, zIndex: 10, background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.08)', padding: 12, minWidth: 180 }}>
          {options.map(opt => (
            <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggleOption(opt)} />
              <span>{translateFn ? translateFn(opt) : opt}</span>
            </label>
          ))}
          {options.length === 0 && <div style={{ color: '#888' }}>{t('upcoming_events.filters.no_options')}</div>}
        </div>
      )}
    </div>
  );
}

export default UpcomingEventsWithFilters; 
