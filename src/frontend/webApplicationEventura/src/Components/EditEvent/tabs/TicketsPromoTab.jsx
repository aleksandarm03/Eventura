import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  Button, 
  Chip,
  Box,
  Divider,
  LinearProgress,
  Switch,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  IconButton,
  ToggleButtonGroup,
  ToggleButton,
  Alert,
  Snackbar,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Collapse
} from '@mui/material';
import { 
  ConfirmationNumber as TicketIcon,
  LocalOffer as PromoIcon,
  Add as AddIcon,
  CalendarToday as CalendarIcon,
  Percent as PercentIcon,
  AccessTime as TimeIcon,
  CheckCircle as ActiveIcon,
  Cancel as InactiveIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Block as DeactivateIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { srLatn } from 'date-fns/locale';
import { eventService } from '../../../services/eventService';
import { useTranslation } from "react-i18next"
import config from '../../../config.js';

import '../styles/TicketsPromoTab.css';

const TicketsPromoTab = ({ eventData, onEventDataUpdate }) => {
  const { t } = useTranslation()

  // Date formatting helper functions - moved to top to avoid temporal dead zone issues
  const formatDateToYYYYMMDD = (date) => {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Funkcija za prikaz datuma u formatu dd.mm.yyyy (za UI)
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    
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

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return t('edit-event.tickets/promo.no-input');
    return formatDate(dateStr);
  };

  // Funkcija za validaciju custom imena
  const isValidCustomName = (name) => {
    if (!name || !name.trim()) return false;
    const trimmedName = name.trim().toUpperCase();
    const reservedNames = ['BESPLATNA', 'FREE', 'REGULAR', 'VIP', 'CUSTOM'];
    
    // Proveri da li je ime rezervisano
    if (reservedNames.includes(trimmedName)) return false;
    
    // Proveri da li već postoji custom tip sa istim imenom
    const existingCustomTypes = eventData?.tipoviUlaznica
      ?.filter(tip => !['BESPLATNA', 'REGULAR', 'VIP'].includes(tip.tip))
      ?.map(tip => tip.tip.toUpperCase()) || [];
    
    return !existingCustomTypes.includes(trimmedName);
  };

  // Funkcija za dobijanje lokalizovanog imena tipa karte
  const getTicketTypeDisplayName = (tip) => {
    switch (tip) {
      case 'BESPLATNA':
        return t('create_event.form.overview.ticket_types.free');
      case 'REGULAR':
        return t('create_event.form.overview.ticket_types.regular');
      case 'VIP':
        return t('create_event.form.overview.ticket_types.vip');
      case 'CUSTOM':
        return t('edit-event.tickets/promo.add.adding-ticket.custom-ticket-type');
      default:
        return tip;
    }
  };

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

  const isSingleDayEvent = () => {
    if (!eventData?.datumOd || !eventData?.datumDo) return false;
    
    try {
      const startDate = new Date(eventData.datumOd);
      const endDate = new Date(eventData.datumDo);
      
      // Resetujemo vreme na početak dana za tačno poređenje
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);
      
      return startDate.getTime() === endDate.getTime();
    } catch (error) {
      return false;
    }
  };

  // Helper function to check if event is free - uklonjeno jer više ne koristimo kapacitet

  const [ticketsData, setTicketsData] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [promoCodes, setPromoCodes] = useState([]);
  const [loadingPromoCodes, setLoadingPromoCodes] = useState(false);
  const [promoUsage, setPromoUsage] = useState({});

  // Dohvatanje podataka o kartama - AŽURIRANO da koristi novu logiku
  useEffect(() => {
    // Ne treba nam više zaseban poziv za karte jer se sve čita iz eventData.tipoviUlaznica
    // koji već sadrži brKupljenihKarata polja
    setLoadingTickets(false);
  }, [eventData?.id]);

  // Dohvatanje iskorišćenih promo kodova
  useEffect(() => {
    const fetchPromoUsage = async () => {
      if (!eventData?.id) return;
      
      try {
        const usage = await eventService.getPromoCodeUsage(eventData.id);
        setPromoUsage(usage);
      } catch (error) {
        setPromoUsage({});
      }
    };

    fetchPromoUsage();
  }, [eventData?.id]);

  // Dohvatanje promo kodova iz eventData - vraćam originalnu logiku
  useEffect(() => {
    
          if (eventData?.promoKodovi) {
        // Konvertuj backend format u frontend format
        const convertedPromoCodes = eventData.promoKodovi.map((promo, index) => {
          
          // Pokušaj da pronađeš promo kod bez obzira na case sensitivity
          const matchingKey = Object.keys(promoUsage).find(key => 
            key.toLowerCase() === promo.naziv.toLowerCase()
          );
          
          const iskorisceno = matchingKey ? promoUsage[matchingKey]?.toString() : '0';
          
          return {
            id: index + 1,
            naziv: promo.naziv,
            popust: promo.popust?.toString() || '0',
            tipPopusta: promo.tipPopusta || 'percent',
            iskorisceno: iskorisceno,
            maxIskoriscenja: promo.maxIskoriscenja?.toString() || '0',
            datumDo: promo.datumDo,
            aktivan: promo.aktivnost
          };
        });
        
        setPromoCodes(convertedPromoCodes);
      } else {
        setPromoCodes([]);
      }
  }, [eventData?.promoKodovi, promoUsage]); // Vraćam promoUsage dependency

    // Funkcija za konvertovanje enum broja u string
  const getTicketTypeString = (ticketType) => {
    switch (ticketType) {
      case 0: return 'BESPLATNA';
      case 1: return 'REGULAR';
      case 2: return 'VIP';
      default: return 'UNKNOWN';
    }
  };  

  // Funkcija za računanje prodaje za svaki tip karte - AŽURIRANO za novu logiku
  const calculateTicketSales = useCallback((eventData) => {
    if (!eventData || !eventData.tipoviUlaznica) return [];
     
    return eventData.tipoviUlaznica.map((tip, index) => {
      // Računamo ukupne statistike za tip
      let ukupnaKolicina = 0;
      let ukupnoKupljeno = 0;
      let cena = 0;
      
      // Za jednodnevne događaje, koristimo samo dnevne karte
      if (isSingleDayEvent()) {
        if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
          tip.dnevneKarte.forEach(dk => {
            ukupnaKolicina += dk.kolicina;
            ukupnoKupljeno += dk.brKupljenihKarata || 0;
            if (cena === 0) cena = dk.cena;
          });
        }
      } else {
        // Za višednevne događaje, koristimo bundle + dnevne karte
        // BUNDLE karta
        if (tip.bundleKarta) {
          ukupnaKolicina += tip.bundleKarta.kolicina;
          ukupnoKupljeno += tip.bundleKarta.brKupljenihKarata || 0;
          cena = tip.bundleKarta.cena;
        }
        
        // Dnevne karte
        if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
          tip.dnevneKarte.forEach(dk => {
            ukupnaKolicina += dk.kolicina;
            ukupnoKupljeno += dk.brKupljenihKarata || 0;
            if (cena === 0) cena = dk.cena; // Uzmi cenu prve dnevne karte ako nema BUNDLE
          });
        }
      }
      
      return {
        id: index + 1,
        tip: tip.tip,
        cena: cena.toString(),
        kolicina: ukupnaKolicina.toString(),
        prodato: ukupnoKupljeno.toString(),
        brKupljenihKarata: ukupnoKupljeno,
        status: 'active',
        bundle: tip.bundleKarta,
        daily: tip.dnevneKarte || []
      };
    });
  }, [isSingleDayEvent]);

  // Nova funkcija za računanje BrKupljenihKarata iz Users kolekcije
  const calculatePurchasedTickets = useCallback(async (eventId) => {
    try {
      // Pozovi backend API koji će proći kroz Users kolekciju i računati BrKupljenihKarata
      const response = await fetch(`${config.API_BASE_URL}/Event/${eventId}/calculate-purchased-tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Greška pri računanju kupljenih karata');
      }

      const result = await response.json();
      
      if (result.success) {
        // Ažuriraj UI sa novim podacima
        const updatedEvent = await eventService.getEventById(eventId);
        if (updatedEvent) {
          // Ažuriraj parent eventData
          if (onEventDataUpdate) {
            onEventDataUpdate(updatedEvent);
          }
          
          // Ažuriraj lokalno stanje
          setTickets(calculateTicketSales(updatedEvent));
          
          setSnackbar({
            open: true,
            message: t('edit-event.tickets/promo.snackbar.purchased-tickets-updated'),
            severity: 'success'
          });
        }
      } else {
        throw new Error(result.message || 'Greška pri računanju kupljenih karata');
      }
      
      return result.success;
    } catch (error) {
      setSnackbar({
        open: true,
        message: `${t('edit-event.tickets/promo.snackbar.count-purchased-tickets-error')} ${error.message}`,
        severity: 'error'
      });
      return false;
    }
  }, [onEventDataUpdate, calculateTicketSales]);

  const [tickets, setTickets] = useState(calculateTicketSales(eventData));

  // Ref za praćenje lokalnih izmena
  const hasLocalChanges = useRef(false);

  // Ažuriram tickets kada se promene tipoviUlaznica u eventData
  useEffect(() => {
    if (eventData && eventData.tipoviUlaznica) {
      setTickets(calculateTicketSales(eventData));
    }
  }, [eventData?.tipoviUlaznica]); // Prati promene u tipoviUlaznica

  // State za expandable sekcije karata
  const [expandedTicketTypes, setExpandedTicketTypes] = useState({});
  
  // State za praćenje prethodnih datuma
  const [previousDates, setPreviousDates] = useState({ datumOd: null, datumDo: null });
  const [lastProcessedDates, setLastProcessedDates] = useState({ datumOd: null, datumDo: null });

  // State za dijalog potvrde brisanja/deaktivacije
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    type: '', // 'deactivate' ili 'delete'
    ticketType: '',
    ticketSubType: '', // 'bundle' ili 'daily'
    dayIndex: null,
    message: ''
  });

  const [createDialog, setCreateDialog] = useState({
    open: false,
    mode: 'promo', // 'promo' ili 'ticket'
    formData: {
      // Promo kod podaci
      naziv: '',
      popust: '',
      tipPopusta: 'percent',
      maxIskoriscenja: '',
      datumDo: null,
      // Karta podaci
      tip: '',
      customTipName: '', // Za custom tipove
      tipKarte: 'bundle', // 'bundle' ili 'daily'
      cena: '',
      kolicina: ''
    },
    error: ''
  });

  const [editDialog, setEditDialog] = useState({
    open: false,
    type: '', // 'ticket' ili 'promo'
    item: null,
    formData: {
      // Default values for ticket fields
      tip: '',
      cena: '',
      kolicina: '',
      // Default values for promo fields
      naziv: '',
      popust: '',
      tipPopusta: 'percent',
      maxIskoriscenja: '',
      datumDo: null,
      aktivan: false
    }
  });

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });

  // Dohvati dostupne tipove karata - samo one koji nisu kreirani
  const getAvailableTicketTypes = () => {
    const predefinedTypes = ['BESPLATNA', 'REGULAR', 'VIP'];
    const existingTypes = eventData?.tipoviUlaznica?.map(tip => tip.tip) || [];
    
    // Filtriraj predefinisane tipove koji nisu kreirani
    const availablePredefined = predefinedTypes.filter(type => !existingTypes.includes(type));
    
    // Uvek dodaj CUSTOM opciju za kreiranje novih tipova
    return [...availablePredefined, 'CUSTOM'];
  };

  const ticketTypes = getAvailableTicketTypes();

  const handleTogglePromoStatus = async (promoId) => {
    try {
      const promoIndex = promoCodes.findIndex(p => p.id === promoId);
      if (promoIndex === -1) return;

      const updatedPromo = {
        ...promoCodes[promoIndex],
        aktivan: !promoCodes[promoIndex].aktivan
      };

      // Ažuriraj lokalno stanje odmah za bolji UX
      setPromoCodes(prev => prev.map(promo => 
        promo.id === promoId 
          ? { ...promo, aktivan: !promo.aktivan }
          : promo
      ));

      // Ažuriraj na backend-u
      await eventService.updatePromoCode(eventData.id, promoIndex, {
        naziv: updatedPromo.naziv,
        aktivnost: updatedPromo.aktivan,
        datumDo: updatedPromo.datumDo,
        popust: parseFloat(updatedPromo.popust) || 0,
        tipPopusta: updatedPromo.tipPopusta || 'percent',
        maxIskoriscenja: parseInt(updatedPromo.maxIskoriscenja) || 0
      });

      setSnackbar({
        open: true,
        message: `${t('edit-event.tickets/promo.snackbar.promo_exist.promo')} "${updatedPromo.naziv}" ${t('edit-event.tickets/promo.snackbar.promo_exist.is')} ${updatedPromo.aktivan ? t('edit-event.tickets/promo.snackbar.promo_exist.active') : t('edit-event.tickets/promo.snackbar.promo_exist.inactive')}`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Greška pri ažuriranju statusa promo koda:', error);
      // Vrati na prethodno stanje ako je došlo do greške
      setPromoCodes(prev => prev.map(promo => 
        promo.id === promoId 
          ? { ...promo, aktivan: !promo.aktivan }
          : promo
      ));
      setSnackbar({
        open: true,
        message: t('edit-event.tickets/promo.snackbar.promo_exist.update-status-error'),
        severity: 'error'
      });
    }
  };

  const handleCreateClick = () => {
    setCreateDialog({ 
      open: true, 
      mode: createDialog.mode,
      formData: {
        naziv: '',
        popust: '',
        tipPopusta: 'percent',
        maxIskoriscenja: '',
        datumDo: null,
        tip: '',
        customTipName: '',
        tipKarte: 'bundle',
        cena: '',
        kolicina: ''
      },
      error: ''
    });
  };

  const handleCreateModeChange = (event, newMode) => {
    if (newMode !== null) {
      setCreateDialog(prev => ({ ...prev, mode: newMode }));
    }
  };

  const isDateValid = (date) => {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    const selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  };

  const handleCreateSubmit = async () => {
    if (createDialog.mode === 'promo') {
      // Provera datuma isteka
      if (!isDateValid(createDialog.formData.datumDo)) {
        setCreateDialog(prev => ({
          ...prev,
          error: t('edit-event.tickets/promo.snackbar.promo_exist.past-date')
        }));
        return;
      }

      // Provera da li već postoji promo kod sa istim imenom
      const existingPromo = promoCodes.find(p => p.naziv === createDialog.formData.naziv);
      if (existingPromo) {
        setSnackbar({
          open: true,
          message: `${t('edit-event.tickets/promo.snackbar.promo_exist.promo-exist')} "${createDialog.formData.naziv}" ${t('edit-event.tickets/promo.snackbar.promo_exist.promo-exist_v2')}.`,
          severity: 'warning'
        });
        handleCreateCancel();
        return;
      }

      try {
        // Kreiranje promo koda na backend-u
        
        await eventService.addPromoCode(eventData.id, {
          naziv: createDialog.formData.naziv,
          datumDo: createDialog.formData.datumDo,
          popust: parseFloat(createDialog.formData.popust) || 0,
          tipPopusta: createDialog.formData.tipPopusta || 'percent',
          maxIskoriscenja: parseInt(createDialog.formData.maxIskoriscenja) || 0
        });

        // Refresh podataka o promo kodovima
        const updatedEvent = await eventService.getEventById(eventData.id);
        if (updatedEvent?.promoKodovi) {
          const convertedPromoCodes = updatedEvent.promoKodovi.map((promo, index) => ({
            id: index + 1,
            naziv: promo.naziv,
            popust: promo.popust?.toString() || '0',
            tipPopusta: promo.tipPopusta || 'percent',
            iskorisceno: promoUsage[promo.naziv]?.toString() || '0', // Vraćam originalnu logiku
            maxIskoriscenja: promo.maxIskoriscenja?.toString() || '0',
            datumDo: promo.datumDo,
            aktivan: promo.aktivnost
          }));
          setPromoCodes(convertedPromoCodes);
        }

        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.promo-successful'),
          severity: 'success'
        });
        handleCreateCancel();
      } catch (error) {
        setSnackbar({
          open: true,
          message: `${t('edit-event.tickets/promo.snackbar.promo-create-error')}: ${error.message}`,
          severity: 'error'
        });
      }
    } else {
             // Kreiranje karte
       // Za jednodnevne događaje, uvek kreiramo dnevnu kartu
       const isSingleDay = isSingleDayEvent();
       
       // Odredi tip karte koji se kreira
       let ticketTypeToCreate = createDialog.formData.tip;
       
       // Ako je custom tip, koristi customTipName
       if (createDialog.formData.tip === 'CUSTOM') {
         if (!createDialog.formData.customTipName.trim()) {
           setSnackbar({
             open: true,
             message: t('edit-event.tickets/promo.snackbar.custom-name-required'),
             severity: 'error'
           });
           return;
         }
         
         if (!isValidCustomName(createDialog.formData.customTipName)) {
           setSnackbar({
             open: true,
             message: t('edit-event.tickets/promo.snackbar.custom-name-invalid'),
             severity: 'error'
           });
           return;
         }
         
         ticketTypeToCreate = createDialog.formData.customTipName.trim();
       }
       
       // Provera da li već postoji bundle ili daily karta za ovaj tip
       const existingTicketType = eventData.tipoviUlaznica.find(t => t.tip === ticketTypeToCreate);
      
      if (existingTicketType) {
        // Ako postoji tip, proveri da li već postoji bundle ili daily karta
        const hasBundle = existingTicketType.bundleKarta !== null;
        const hasDaily = existingTicketType.dnevneKarte && existingTicketType.dnevneKarte.length > 0;
        
        // Za jednodnevne događaje, proveri samo dnevne karte
        if (isSingleDay) {
                     if (hasDaily) {
             setSnackbar({
               open: true,
               message: `${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist')} "${ticketTypeToCreate}" ${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist_v2')} (dnevna karta)`,
               severity: 'warning'
             });
             handleCreateCancel();
             return;
           }
        } else {
          // Za višednevne događaje, proveri bundle i daily karte
                     if (createDialog.formData.tipKarte === 'bundle' && hasBundle) {
             setSnackbar({
               open: true,
               message: `${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist')} "${ticketTypeToCreate}" ${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist_v2')} (bundle)`,
               severity: 'warning'
             });
             handleCreateCancel();
             return;
           }
           
           if (createDialog.formData.tipKarte === 'daily' && hasDaily) {
             setSnackbar({
               open: true,
               message: `${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist')} "${ticketTypeToCreate}" ${t('edit-event.tickets/promo.snackbar.ticket-type.ticket-type-exist_v2')} (daily)`,
               severity: 'warning'
             });
             handleCreateCancel();
             return;
           }
        }
        
        // Ako ne postoji bundle ili daily za ovaj tip, dozvoli kreiranje
        // Ali treba da se ažurira postojeći tip umesto kreiranja novog
        try {
          const newQuantity = parseInt(createDialog.formData.kolicina);
          const newCena = ticketTypeToCreate === 'BESPLATNA' ? 0 : parseFloat(createDialog.formData.cena);

          // Za jednodnevne događaje, uvek kreiramo dnevnu kartu
          if (isSingleDay) {
            const updatedTicketType = {
              ...existingTicketType,
              dnevneKarte: [
                ...(existingTicketType.dnevneKarte || []),
                {
                  dan: 1,
                  datum: formatDateToYYYYMMDD(new Date(eventData.datumOd)),
                  cena: newCena,
                  kolicina: newQuantity,
                  brKupljenihKarata: 0
                }
              ]
            };

            const updatedTicketTypes = eventData.tipoviUlaznica.map(t => 
              t.tip === ticketTypeToCreate ? updatedTicketType : t
            );

            await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

            // Ažuriraj lokalno eventData stanje odmah za UI refresh
            const updatedEventData = {
              ...eventData,
              tipoviUlaznica: updatedTicketTypes
            };
            
            // Označi da postoje lokalne izmene
            hasLocalChanges.current = true;
            
            // Ažuriraj lokalno stanje za UI refresh
            setTickets(calculateTicketSales(updatedEventData));
            
            // Ažuriraj parent eventData
            if (onEventDataUpdate) {
              onEventDataUpdate(updatedEventData);
            }
            
            setSnackbar({
              open: true,
              message: t('edit-event.tickets/promo.snackbar.ticket-successful'),
              severity: 'success'
            });
            handleCreateCancel();
            return;
          } else {
            // Za višednevne događaje, koristi postojeću logiku
            const updatedTicketType = {
              ...existingTicketType,
              bundleKarta: createDialog.formData.tipKarte === 'bundle' ? {
                cena: newCena,
                kolicina: newQuantity,
                brKupljenihKarata: 0
              } : existingTicketType.bundleKarta,
              dnevneKarte: createDialog.formData.tipKarte === 'daily' ? [
                ...(existingTicketType.dnevneKarte || []),
                ...generateEventDates(eventData).map((date, index) => ({
                  dan: index + 1,
                  datum: formatDateToYYYYMMDD(date),
                  cena: newCena,
                  kolicina: newQuantity,
                  brKupljenihKarata: 0
                }))
              ] : existingTicketType.dnevneKarte
            };

            const updatedTicketTypes = eventData.tipoviUlaznica.map(t => 
              t.tip === ticketTypeToCreate ? updatedTicketType : t
            );

            await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

            // Ažuriraj lokalno eventData stanje odmah za UI refresh
            const updatedEventData = {
              ...eventData,
              tipoviUlaznica: updatedTicketTypes
            };
            
            // Označi da postoje lokalne izmene
            hasLocalChanges.current = true;
            
            // Ažuriraj lokalno stanje za UI refresh
            setTickets(calculateTicketSales(updatedEventData));
            
            // Ažuriraj parent eventData
            if (onEventDataUpdate) {
              onEventDataUpdate(updatedEventData);
            }
            
            setSnackbar({
              open: true,
              message: t('edit-event.tickets/promo.snackbar.ticket-successful'),
              severity: 'success'
            });
            handleCreateCancel();
            return;
          }
        } catch (error) {
          console.error('Greška pri ažuriranju karte:', error);
          setSnackbar({
            open: true,
            message: t('edit-event.tickets/promo.snackbar.ticket-create-error'),
            severity: 'error'
          });
          return;
        }
      }

      try {
        // Uklonjena validacija kapaciteta
        const newQuantity = parseInt(createDialog.formData.kolicina);
                 const newCena = ticketTypeToCreate === 'BESPLATNA' ? 0 : parseFloat(createDialog.formData.cena);

         // Za jednodnevne događaje, uvek kreiramo dnevnu kartu
         if (isSingleDayEvent()) {
           const newTicketType = {
             tip: ticketTypeToCreate,
            bundleKarta: null,
            dnevneKarte: [{
              dan: 1,
              datum: formatDateToYYYYMMDD(new Date(eventData.datumOd)),
              cena: newCena,
              kolicina: newQuantity,
              brKupljenihKarata: 0
            }]
          };

          const updatedTicketTypes = [
            ...eventData.tipoviUlaznica,
            newTicketType
          ];

          await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

          // Ažuriraj lokalno eventData stanje odmah za UI refresh
          const updatedEventData = {
            ...eventData,
            tipoviUlaznica: updatedTicketTypes
          };
          
          // Označi da postoje lokalne izmene
          hasLocalChanges.current = true;
          
          // Ažuriraj lokalno stanje za UI refresh
          setTickets(calculateTicketSales(updatedEventData));
          
          // Ažuriraj parent eventData
          if (onEventDataUpdate) {
            onEventDataUpdate(updatedEventData);
          }
          
          setSnackbar({
            open: true,
            message: t('edit-event.tickets/promo.snackbar.ticket-successful'),
            severity: 'success'
          });
          handleCreateCancel();
                 } else {
           // Kreiranje nove karte za višednevne događaje - dodaj u tipoviUlaznica
           const newTicketType = {
             tip: ticketTypeToCreate,
            bundleKarta: createDialog.formData.tipKarte === 'bundle' ? {
              cena: newCena,
              kolicina: newQuantity,
              brKupljenihKarata: 0
            } : null,
            dnevneKarte: createDialog.formData.tipKarte === 'daily' ? generateEventDates(eventData).map((date, index) => ({
              dan: index + 1,
              datum: formatDateToYYYYMMDD(date),
              cena: newCena,
              kolicina: newQuantity,
              brKupljenihKarata: 0
            })) : []
          };

          const updatedTicketTypes = [
            ...eventData.tipoviUlaznica,
            newTicketType
          ];

          await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

          // Ažuriraj lokalno eventData stanje odmah za UI refresh
          const updatedEventData = {
            ...eventData,
            tipoviUlaznica: updatedTicketTypes
          };
          
          // Označi da postoje lokalne izmene
          hasLocalChanges.current = true;
          
          // Ažuriraj lokalno stanje za UI refresh
          setTickets(calculateTicketSales(updatedEventData));
          
          // Ažuriraj parent eventData
          if (onEventDataUpdate) {
            onEventDataUpdate(updatedEventData);
          }
          
          setSnackbar({
            open: true,
            message: t('edit-event.tickets/promo.snackbar.ticket-successful'),
            severity: 'success'
          });
          handleCreateCancel();
        }
      } catch (error) {
        console.error('Greška pri kreiranju karte:', error);
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-create-error'),
          severity: 'error'
        });
      }
    }
  };

  const handleCreateCancel = () => {
    setCreateDialog({ 
      open: false, 
      mode: createDialog.mode,
      formData: {
        naziv: '',
        popust: '',
        tipPopusta: 'percent',
        maxIskoriscenja: '',
        datumDo: null,
        tip: '',
        customTipName: '',
        tipKarte: 'bundle',
        cena: '',
        kolicina: ''
      },
      error: ''
    });
  };

  // Funkcija za automatsko kreiranje dnevne karte za određeni dan
  const handleCreateDailyTicketForDay = async (tipKarte, dan, datum) => {
    try {
      // Pronađi postojeći tip ulaznice
      const existingTicketType = eventData.tipoviUlaznica.find(t => t.tip === tipKarte);
      
      if (!existingTicketType) {
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-type-not-found'),
          severity: 'error'
        });
        return;
      }

      // Odredi cenu i količinu za novu dnevnu kartu
      let newCena = 0;
      let newKolicina = 10; // Default vrednost

      // Prvo pokušaj da uzmeš prosečne vrednosti od postojećih dnevnih karata
      if (existingTicketType.dnevneKarte && existingTicketType.dnevneKarte.length > 0) {
        const averages = calculateDailyTicketAverages(tipKarte, eventData);
        newCena = averages.avgCena || 0;
        newKolicina = averages.avgKolicina || 10;
      }
      // Ako nema dnevnih karata, uzmi vrednosti od bundle karte
      else if (existingTicketType.bundleKarta) {
        newCena = existingTicketType.bundleKarta.cena || 0;
        newKolicina = Math.max(1, Math.floor((existingTicketType.bundleKarta.kolicina || 10) / Math.max(1, generateEventDates(eventData).length)));
      }
      // Ako nema ni bundle karte, koristi default vrednosti
      else {
        newCena = tipKarte === 'BESPLATNA' ? 0 : 1000; // Default cena 1000 RSD
        newKolicina = 10; // Default količina
      }

      // Kreiraj novu dnevnu kartu
      const newDailyTicket = {
        dan: dan,
        datum: datum,
        cena: newCena,
        kolicina: newKolicina,
        brKupljenihKarata: 0
      };

      // Ažuriraj postojeći tip ulaznice
      const updatedTicketType = {
        ...existingTicketType,
        dnevneKarte: [
          ...(existingTicketType.dnevneKarte || []),
          newDailyTicket
        ]
      };

      const updatedTicketTypes = eventData.tipoviUlaznica.map(t => 
        t.tip === tipKarte ? updatedTicketType : t
      );

      // Ažuriraj na backend-u
      await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

      // Ažuriraj lokalno eventData stanje odmah za UI refresh
      const updatedEventData = {
        ...eventData,
        tipoviUlaznica: updatedTicketTypes
      };
      
      // Označi da postoje lokalne izmene
      hasLocalChanges.current = true;
      
      // Ažuriraj lokalno stanje za UI refresh
      setTickets(calculateTicketSales(updatedEventData));
      
      // Ažuriraj parent eventData
      if (onEventDataUpdate) {
        onEventDataUpdate(updatedEventData);
      }

      setSnackbar({
        open: true,
        message: `${t('edit-event.tickets/promo.snackbar.daily-ticket-created-v1')} ${dan} ${t('edit-event.tickets/promo.snackbar.daily-ticket-created-v2')}`,
        severity: 'success'
      });

    } catch (error) {
      setSnackbar({
        open: true,
        message: t('edit-event.tickets/promo.snackbar.daily-ticket-create-error'),
        severity: 'error'
      });
    }
  };

  const handleEditClick = (type, item) => {
    if (type === 'promo') {
      setEditDialog({
        open: true,
        type: 'promo',
        item: item,
        formData: {
          naziv: item.naziv,
          popust: item.popust,
          tipPopusta: item.tipPopusta,
          maxIskoriscenja: item.maxIskoriscenja,
          datumDo: new Date(item.datumDo),
          aktivan: item.aktivan
        }
      });
    } else {
      // Ako je BUNDLE karta
      if (item.isBundle && item.bundle) {
        setEditDialog({
          open: true,
          type: 'ticket',
          item: item,
          formData: {
            tip: item.tip,
            cena: item.bundle.cena || item.cena,
            kolicina: item.bundle.kolicina,
            isBundle: true
          }
        });
      }
      // Ako je dnevna karta
      else if (item.isDaily && item.dailyTicket) {
        setEditDialog({
          open: true,
          type: 'ticket',
          item: item,
          formData: {
            tip: item.tip,
            cena: item.dailyTicket.cena,
            kolicina: item.dailyTicket.kolicina,
            isDaily: true,
            dailyIndex: item.dailyIndex,
            dailyTicket: item.dailyTicket
          }
        });
      }
      // Ako je stara logika (fallback)
      else {
      setEditDialog({
        open: true,
        type: 'ticket',
        item: item,
        formData: {
          tip: item.tip,
          cena: item.cena,
          kolicina: item.kolicina
        }
      });
      }
    }
  };

  const handleEditSubmit = async () => {
    if (editDialog.type === 'promo') {
      try {
        const promoIndex = promoCodes.findIndex(p => p.id === editDialog.item.id);
        if (promoIndex === -1) return;

        // Ažuriraj na backend-u
        await eventService.updatePromoCode(eventData.id, promoIndex, {
          naziv: editDialog.formData.naziv,
          aktivnost: editDialog.formData.aktivan,
          datumDo: editDialog.formData.datumDo,
          popust: parseFloat(editDialog.formData.popust) || 0,
          tipPopusta: editDialog.formData.tipPopusta || 'percent',
          maxIskoriscenja: parseInt(editDialog.formData.maxIskoriscenja) || 0
        });

        // Ažuriraj lokalno stanje
        setPromoCodes(prev => prev.map(promo => 
          promo.id === editDialog.item.id 
            ? { ...promo, ...editDialog.formData }
            : promo
        ));

        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.promo-update-successful'),
          severity: 'success'
        });
        handleEditCancel();
      } catch (error) {
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.promo-update-error'),
          severity: 'error'
        });
      }
    } else {
      // Ažuriranje karte
      try {
        const ticketIndex = eventData.tipoviUlaznica.findIndex(t => t.tip === editDialog.item.tip);
        if (ticketIndex === -1) return;

         const updatedTicketTypes = [...eventData.tipoviUlaznica];
         const currentTicketType = updatedTicketTypes[ticketIndex];

         // Ako je BUNDLE karta
         if (editDialog.formData.isBundle && currentTicketType.bundleKarta) {
          const newQuantity = parseInt(editDialog.formData.kolicina);
          const newCena = parseFloat(editDialog.formData.cena);
          
          // Uklonjena validacija kapaciteta

           // Ažuriraj BUNDLE kartu - čuvaj postojeći broj kupljenih karata
           currentTicketType.bundleKarta.kolicina = newQuantity;
           currentTicketType.bundleKarta.cena = newCena;
           // brKupljenihKarata ostaje nepromenjen
         }
         // Ako je dnevna karta
         else if (editDialog.formData.isDaily && currentTicketType.dnevneKarte) {
           const dailyIndex = editDialog.formData.dailyIndex;
           if (dailyIndex >= 0 && dailyIndex < currentTicketType.dnevneKarte.length) {
             const newQuantity = parseInt(editDialog.formData.kolicina);
             const newCena = parseFloat(editDialog.formData.cena);
             
             // Uklonjena validacija kapaciteta

             // Ažuriraj dnevnu kartu - čuvaj postojeći broj kupljenih karata
             currentTicketType.dnevneKarte[dailyIndex].kolicina = newQuantity;
             currentTicketType.dnevneKarte[dailyIndex].cena = newCena;
             // brKupljenihKarata ostaje nepromenjen
           }
         }
         // Ako je stara logika (fallback)
         else {
           const newQuantity = parseInt(editDialog.formData.kolicina);
           const newCena = parseFloat(editDialog.formData.cena);
           
           // Uklonjena validacija kapaciteta

           // Ažuriraj staru logiku
           currentTicketType.kolicina = newQuantity;
           currentTicketType.cena = newCena;
         }

        await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

        // Ažuriraj lokalno eventData stanje odmah za UI refresh
        const updatedEventData = {
          ...eventData,
          tipoviUlaznica: updatedTicketTypes
        };
        
        // Označi da postoje lokalne izmene
        hasLocalChanges.current = true;
        
        // Ažuriraj lokalno stanje za UI refresh
         setTickets(calculateTicketSales(updatedEventData));
        
        // Ažuriraj parent eventData
        if (onEventDataUpdate) {
          onEventDataUpdate(updatedEventData);
        }

        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-update-successful'),
          severity: 'success'
        });
        handleEditCancel();
      } catch (error) {
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-update-error'),
          severity: 'error'
        });
      }
    }
  };

  const handleEditCancel = () => {
    setEditDialog({ open: false, type: '', item: null, formData: {} });
  };

  const handleFormChange = (field, value) => {
    // Ako se promeni tip karte, resetuj cenu i količinu
    if (field === 'tipKarte') {
      setCreateDialog(prev => ({
        ...prev,
        formData: {
          ...prev.formData,
          [field]: value,
          cena: '',
          kolicina: ''
        }
      }));
    } else if (field === 'tip') {
      // Ako se promeni tip, resetuj custom ime, cenu i količinu
      // Takođe proveri da li izabrani tip još uvek postoji u listi (ako je kreiran u međuvremenu)
      const availableTypes = getAvailableTicketTypes();
      const newValue = availableTypes.includes(value) ? value : '';
      
      setCreateDialog(prev => ({
        ...prev,
        formData: {
          ...prev.formData,
          [field]: newValue,
          customTipName: '',
          cena: '',
          kolicina: ''
        }
      }));
    } else {
      // Ažuriraj create dialog form data
      setCreateDialog(prev => ({
        ...prev,
        formData: {
          ...prev.formData,
          [field]: value
        }
      }));
    }
  };

  const handleEditFormChange = (field, value) => {
    // Ažuriraj edit dialog form data
    setEditDialog(prev => ({
      ...prev,
      formData: {
        ...prev.formData,
        [field]: value
      }
    }));
  };

  // Funkcije za expandable sekcije karata
  const handleToggleTicketType = (ticketType) => {
    setExpandedTicketTypes(prev => ({
      ...prev,
      [ticketType]: !prev[ticketType]
    }));
  };

  const isTicketTypeExpanded = (ticketType) => {
    return expandedTicketTypes[ticketType] || false;
  };

  // Funkcija za formatiranje datuma dnevnih karata
  const formatTicketDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}.${month}.${year}`;
    } catch (error) {
      return dateStr;
    }
  };

  // Funkcija za izračunavanje proseka dnevnih karata za određeni tip
  const calculateDailyTicketAverages = useCallback((ticketType, eventDataToUse = eventData) => {
    const tipUlaznice = eventDataToUse.tipoviUlaznica.find(t => t.tip === ticketType);
    if (!tipUlaznice?.dnevneKarte || tipUlaznice.dnevneKarte.length === 0) {
      return { avgCena: 0, avgKolicina: 0 };
    }

    const dnevneKarte = tipUlaznice.dnevneKarte;
    const totalCena = dnevneKarte.reduce((sum, dk) => sum + dk.cena, 0);
    const totalKolicina = dnevneKarte.reduce((sum, dk) => sum + dk.kolicina, 0);

    return {
      avgCena: Math.round(totalCena / dnevneKarte.length), // Zaokrugljivanje na 2 decimale
      avgKolicina: Math.round(totalKolicina / dnevneKarte.length) // Zaokrugljivanje na ceo broj
    };
  }, [eventData?.tipoviUlaznica]);

  // Funkcija za generisanje datuma između datumOd i datumDo
  const generateEventDates = useCallback((eventDataToUse = eventData) => {
    if (!eventDataToUse?.datumOd || !eventDataToUse?.datumDo) return [];
    
    const dates = [];
    
    // Koristimo samo datum bez vremena za konzistentnost sa datepicker-om
    // Parsiramo ISO string i kreiramo Date objekat sa samo datumom
    const startDateStr = eventDataToUse.datumOd.split('T')[0]; // Uzimamo samo yyyy-mm-dd deo
    const endDateStr = eventDataToUse.datumDo.split('T')[0];
    
    const startDate = new Date(startDateStr + 'T00:00:00');
    const endDate = new Date(endDateStr + 'T00:00:00');
    
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      dates.push(new Date(date));
    }
    
    return dates;
  }, [eventData?.datumOd, eventData?.datumDo]);

  // Funkcija za automatsko ažuriranje karata
  const handleAutomaticTicketUpdate = useCallback(async () => {
    
    // Dodatna provera: da li su trenutni datumi već obrađeni
    const currentDatumOd = eventData?.datumOd;
    const currentdatumDo = eventData?.datumDo;
    
    if (lastProcessedDates.datumOd === currentDatumOd && lastProcessedDates.datumDo === currentdatumDo) {
      return;
    }
    
    try {
      const eventDates = generateEventDates(eventData); // Array of Date objects for each day of the event
      const isCurrentlySingleDay = eventDates.length === 1;

      if (eventDates.length === 0) {
        return;
      }

      const updatedTicketTypes = [...eventData.tipoviUlaznica];

      let hasChanges = false;

      updatedTicketTypes.forEach((tipUlaznice) => {

        if (!tipUlaznice.dnevneKarte) {
          tipUlaznice.dnevneKarte = [];
        }

        // Ako je događaj postao jednodnevni, resetuj bundle kartu
        if (isCurrentlySingleDay && tipUlaznice.bundleKarta) {
          tipUlaznice.bundleKarta = null;
          hasChanges = true;
        }

        // Create a map of existing daily tickets by their YYYY-MM-DD date string
        // Only keep the first one if duplicates exist to resolve database inconsistencies
        const existingDailyTicketsMap = new Map();
        tipUlaznice.dnevneKarte.forEach(dk => {
          // Koristimo istu logiku za parsiranje datuma kao u formatDate funkciji
          let dateKey;
          if (dk.datum.includes('T')) {
            // Ako je ISO format, uzimamo samo yyyy-mm-dd deo
            dateKey = dk.datum.split('T')[0];
          } else {
            // Ako je već yyyy-mm-dd format
            dateKey = dk.datum;
          }
          
          if (!existingDailyTicketsMap.has(dateKey)) {
            existingDailyTicketsMap.set(dateKey, dk);
          } else {
            // If a duplicate date is found, it means we have more tickets than days for that date.
            // This is a change that needs to be fixed.
            hasChanges = true;
          }
        });

        const newDnevneKarte = [];
        eventDates.forEach((date, dayIndex) => {
          // Koristimo formatDateToYYYYMMDD za konzistentnost sa BasicInfoTab
          const dateString = formatDateToYYYYMMDD(date);

          let existingTicketForDate = existingDailyTicketsMap.get(dateString);

          if (existingTicketForDate) {
            // If a ticket for this date already exists, use it but ensure consistency
            newDnevneKarte.push({
              ...existingTicketForDate,
              dan: dayIndex + 1, // Ensure 'dan' is correct based on new order
              datum: dateString, // Ensure datum is consistently YYYY-MM-DD
              brKupljenihKarata: existingTicketForDate.brKupljenihKarata || 0 // Čuvaj postojeći broj kupljenih karata
            });
          }
          // Ako ne postoji karta za ovaj datum, NE kreiramo je automatski
          // Korisnik će morati da je kreira ručno
        });

        // Check if the number of daily tickets has changed (i.e., some were removed)
        if (newDnevneKarte.length !== tipUlaznice.dnevneKarte.length) {
          hasChanges = true;
        }

        // Check if the order or content of daily tickets has changed
        // This is a simple stringify comparison, could be more robust
        if (JSON.stringify(newDnevneKarte) !== JSON.stringify(tipUlaznice.dnevneKarte)) {
          hasChanges = true;
        }

        tipUlaznice.dnevneKarte = newDnevneKarte;
      });

      if (hasChanges) {
        await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

        // Ažuriraj lokalno eventData stanje odmah za UI refresh
        const localUpdatedEventData = {
          ...eventData,
          tipoviUlaznica: updatedTicketTypes
        };
        
        // Označi da postoje lokalne izmene
        hasLocalChanges.current = true;
        
        // Ažuriraj lokalno stanje za UI refresh
        setTickets(calculateTicketSales(localUpdatedEventData));
        
        // Ažuriraj parent eventData
        if (onEventDataUpdate) {
          onEventDataUpdate(localUpdatedEventData);
        }
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: t('edit-event.tickets/promo.snackbar.auto-update-ticket-error'),
        severity: 'error'
      });
    }
  }, [eventData?.tipoviUlaznica, eventData?.id, eventData?.datumOd, eventData?.datumDo, lastProcessedDates, calculateTicketSales, generateEventDates, calculateDailyTicketAverages, formatDateToYYYYMMDD]);



  const calculateProgress = (prodato, kolicina) => {
    if (!kolicina || kolicina === 0) return 0;
    return (parseInt(prodato) / parseInt(kolicina)) * 100;
  };

  const calculatePromoProgress = (iskorisceno, maxIskoriscenja) => {
    if (!maxIskoriscenja || maxIskoriscenja === 0) return 0;
    return (parseInt(iskorisceno) / parseInt(maxIskoriscenja)) * 100;
  };

  const getCreateButtonText = () => {
    return createDialog.mode === 'promo' ? t('edit-event.tickets/promo.add-promo') : t('edit-event.tickets/promo.add-ticket');
  };

  const isFormValid = () => {
    if (createDialog.mode === 'promo') {
      return createDialog.formData.naziv && 
             createDialog.formData.popust && 
             createDialog.formData.maxIskoriscenja && 
             createDialog.formData.datumDo;
    } else {
      // Za jednodnevne događaje, ne treba nam tipKarte jer uvek kreiramo dnevnu kartu
      const isSingleDay = isSingleDayEvent();
      
      // Osnovne validacije
      const basicValid = createDialog.formData.tip && 
                        (isSingleDay || createDialog.formData.tipKarte) &&
                        createDialog.formData.kolicina;
      
      // Validacija cene - BESPLATNA karta ne treba cenu, ostale da
      const priceValid = createDialog.formData.tip === 'BESPLATNA' || 
                        (createDialog.formData.tip === 'CUSTOM' && createDialog.formData.customTipName.trim() === 'BESPLATNA') ||
                        createDialog.formData.cena;
      
      // Validacija custom imena ako je tip CUSTOM
      const customNameValid = createDialog.formData.tip !== 'CUSTOM' || 
                             (createDialog.formData.customTipName.trim() && isValidCustomName(createDialog.formData.customTipName));
      
      return basicValid && priceValid && customNameValid;
    }
  };

  // Resetuj form ako izabrani tip više nije dostupan ili aktiviraj CUSTOM ako je jedini
  useEffect(() => {
    if (createDialog.open) {
      const availableTypes = getAvailableTicketTypes();
      
      // Ako je samo CUSTOM dostupan i ništa nije izabrano, aktiviraj CUSTOM
      if (availableTypes.length === 1 && availableTypes[0] === 'CUSTOM' && !createDialog.formData.tip) {
        setCreateDialog(prev => ({
          ...prev,
          formData: {
            ...prev.formData,
            tip: 'CUSTOM'
          }
        }));
      }
      // Ako izabrani tip više nije dostupan, resetuj
      else if (createDialog.formData.tip && !availableTypes.includes(createDialog.formData.tip)) {
        setCreateDialog(prev => ({
          ...prev,
          formData: {
            ...prev.formData,
            tip: availableTypes.length === 1 && availableTypes[0] === 'CUSTOM' ? 'CUSTOM' : '',
            customTipName: '',
            cena: '',
            kolicina: ''
          }
        }));
      }
    }
  }, [eventData?.tipoviUlaznica, createDialog.open]);

  // Optimizovan useEffect za automatsko ažuriranje karata
  useEffect(() => {
    
    // Inicijalizacija previousDates kada se komponenta učita
    if (eventData?.datumOd && eventData?.datumDo && !previousDates.datumOd && !previousDates.datumDo) {
      setPreviousDates({
        datumOd: eventData.datumOd,
        datumDo: eventData.datumDo
      });
      
      // Prilikom inicijalnog učitavanja, proveri da li postoje dnevne karte sa potencijalno nekonzistentnim podacima
      if (eventData?.tipoviUlaznica) {
        const hasExistingDailyTickets = eventData.tipoviUlaznica.some(tip => 
          tip.dnevneKarte && tip.dnevneKarte.length > 0
        );
        
        if (hasExistingDailyTickets) {
          
          // Dodatna provera: da li su trenutni datumi već obrađeni
          const alreadyProcessed = 
            lastProcessedDates.datumOd === eventData.datumOd && 
            lastProcessedDates.datumDo === eventData.datumDo;
          
          if (!alreadyProcessed) {
            handleAutomaticTicketUpdate();
            setLastProcessedDates({
              datumOd: eventData.datumOd,
              datumDo: eventData.datumDo
            });
          }
        }
      }
      
      return; // Izlazimo jer je ovo samo inicijalizacija
    }
    
    // Proveri da li se datumi stvarno promenili
    if (eventData?.datumOd && eventData?.datumDo && eventData?.tipoviUlaznica && previousDates.datumOd && previousDates.datumDo) {
      const currentDatumOd = eventData.datumOd;
      const currentdatumDo = eventData.datumDo;
      
      // Proveri da li se datumi promenili
      const datesChanged = 
        previousDates.datumOd !== currentDatumOd || 
        previousDates.datumDo !== currentdatumDo;
      
      if (datesChanged) {
        // Dodatna provera: da li su trenutni datumi već obrađeni
        const alreadyProcessed = 
          lastProcessedDates.datumOd === currentDatumOd && 
          lastProcessedDates.datumDo === currentdatumDo;
        
        if (alreadyProcessed) {
          // Ažuriraj prethodne datume bez pozivanja funkcije
          setPreviousDates({
            datumOd: currentDatumOd,
            datumDo: currentdatumDo
          });
          return;
        }
        
        // Proveri da li postoje dnevne karte za poređenje
        const hasExistingDailyTickets = eventData.tipoviUlaznica.some(tip => 
          tip.dnevneKarte && tip.dnevneKarte.length > 0
        );
        
        if (hasExistingDailyTickets) {
          
          // Dodatna provera: da li su trenutni datumi već obrađeni
          const alreadyProcessed = 
            lastProcessedDates.datumOd === currentDatumOd && 
            lastProcessedDates.datumDo === currentdatumDo;
          
          if (!alreadyProcessed) {
            handleAutomaticTicketUpdate();
            
            // Ažuriraj prethodne datume i označi kao obrađene
            setPreviousDates({
              datumOd: currentDatumOd,
              datumDo: currentdatumDo
            });
            setLastProcessedDates({
              datumOd: currentDatumOd,
              datumDo: currentdatumDo
            });
          } else {
            // Samo ažuriraj prethodne datume
            setPreviousDates({
              datumOd: currentDatumOd,
              datumDo: currentdatumDo
            });
          }
        }
      }
    }
  }, [eventData?.datumOd, eventData?.datumDo, eventData?.tipoviUlaznica, previousDates, lastProcessedDates, handleAutomaticTicketUpdate]);

  const handleCreateBundleTicket = async (ticketType) => {
    try {
      const existingTicketType = eventData.tipoviUlaznica.find(t => t.tip === ticketType);
      if (!existingTicketType) {
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-type-not-found'),
          severity: 'error'
        });
        return;
      }

      let newCena = 0;
      let newKolicina = 10; // Default količina

      // Ako postoje dnevne karte, uzmi prosečne vrednosti
      if (existingTicketType.dnevneKarte && existingTicketType.dnevneKarte.length > 0) {
        const averages = calculateDailyTicketAverages(ticketType, eventData);
        newCena = averages.avgCena || 0;
        newKolicina = Math.max(1, (averages.avgKolicina || 10) * generateEventDates(eventData).length);
      } else {
        // Ako nema dnevnih karata, koristi default vrednosti
        newCena = ticketType === 'BESPLATNA' ? 0 : 1000; // Default cena 1000 RSD
        newKolicina = 10; // Default količina
      }

      // Kreiraj bundle kartu sa ispravnom strukturom
      const updatedTicketType = {
        ...existingTicketType,
        bundleKarta: {
          cena: newCena,
          kolicina: newKolicina,
          brKupljenihKarata: 0
        }
      };

      const updatedTicketTypes = eventData.tipoviUlaznica.map(t => 
        t.tip === ticketType ? updatedTicketType : t
      );

      await eventService.updateEventTicketTypes(eventData.id, updatedTicketTypes);

      // Ažuriraj lokalno eventData stanje odmah za UI refresh
      const updatedEventData = {
        ...eventData,
        tipoviUlaznica: updatedTicketTypes
      };
      
      // Označi da postoje lokalne izmene
      // Označi da postoje lokalne izmene
      hasLocalChanges.current = true;
      
      // Ažuriraj lokalno stanje za UI refresh
      setTickets(calculateTicketSales(updatedEventData));
      
      // Ažuriraj parent eventData
      if (onEventDataUpdate) {
        onEventDataUpdate(updatedEventData);
      }
      
      setSnackbar({
        open: true,
        message: `${t('edit-event.tickets/promo.snackbar.bundle-ticket-created-v1')} "${ticketType}" ${t('edit-event.tickets/promo.snackbar.bundle-ticket-created-v2')}`,
        severity: 'success'
      });

    } catch (error) {
      setSnackbar({
        open: true,
        message: t('edit-event.tickets/promo.snackbar.bundle-ticket-create-error'),
        severity: 'error'
      });
    }
  };

  // Funkcija za toggle statusa karte (aktivacija/deaktivacija) - za jednodnevne događaje
  const handleToggleTicketConfirm = (ticketType, ticketSubType, dayIndex = null) => {
    // Pronađi postojeću karticu da proverimo njen trenutni status
    const existingTicketType = eventData.tipoviUlaznica.find(t => t.tip === ticketType);
    let isCurrentlyActive = false;
    
    if (ticketSubType === 'bundle' && existingTicketType?.bundleKarta) {
      isCurrentlyActive = existingTicketType.bundleKarta.aktivna ?? true;
    } else if (ticketSubType === 'daily' && existingTicketType?.dnevneKarte) {
      // Za dnevne karte, koristi dayIndex direktno jer je već 0-based
      const dailyTicket = existingTicketType.dnevneKarte[dayIndex];
      isCurrentlyActive = dailyTicket?.aktivna ?? true;
    }
    
    if (isCurrentlyActive) {
      handleDeactivateTicketConfirm(ticketType, ticketSubType, dayIndex);
    } else {
      handleActivateTicketConfirm(ticketType, ticketSubType, dayIndex);
    }
  };

  // Funkcija za otvaranje potvrde deaktivacije karte
  const handleDeactivateTicketConfirm = (ticketType, ticketSubType, dayIndex = null) => {
    setConfirmDialog({
      open: true,
      type: 'deactivate',
      ticketType,
      ticketSubType,
      dayIndex,
      message: ticketSubType === 'bundle' 
        ? t('edit-event.tickets/promo.confirm.deactivate-bundle', { type: ticketType })
        : t('edit-event.tickets/promo.confirm.deactivate-daily', { type: ticketType })
    });
  };

  // Funkcija za otvaranje potvrde aktivacije karte
  const handleActivateTicketConfirm = (ticketType, ticketSubType, dayIndex = null) => {
    setConfirmDialog({
      open: true,
      type: 'activate',
      ticketType,
      ticketSubType,
      dayIndex,
      message: ticketSubType === 'bundle' 
        ? t('edit-event.tickets/promo.confirm.activate-bundle', { type: ticketType })
        : t('edit-event.tickets/promo.confirm.activate-daily', { type: ticketType })
    });
  };

  // Funkcija za otvaranje potvrde brisanja karte
  const handleDeleteTicketConfirm = (ticketType, ticketSubType, dayIndex = null) => {
    setConfirmDialog({
      open: true,
      type: 'delete',
      ticketType,
      ticketSubType,
      dayIndex,
      message: ticketSubType === 'bundle' 
        ? t('edit-event.tickets/promo.confirm.delete-bundle', { type: ticketType })
        : t('edit-event.tickets/promo.confirm.delete-daily', { type: ticketType })
    });
  };

  // Funkcija za potvrdu akcije (aktivacija/deaktivacija/brisanje)
  const handleConfirmAction = async () => {
    try {
      const { type, ticketType, ticketSubType, dayIndex } = confirmDialog;
      
      // Backend očekuje TicketTypeId kao string vrednost tipa (npr. "BESPLATNA", "REGULAR")
      // Ne indeks, već string vrednost tipa
      const ticketTypeIdString = ticketType;
      
      // Za dnevne karte, konvertuj dayIndex iz 0-based u 1-based (Dan property je 1-based)
      const adjustedDayIndex = ticketSubType === 'daily' && dayIndex !== null ? dayIndex + 1 : dayIndex;
      
      if (type === 'activate') {
        await eventService.activateTicket(eventData.id, ticketTypeIdString, ticketSubType, adjustedDayIndex);
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-activated'),
          severity: 'success'
        });
      } else if (type === 'deactivate') {
        await eventService.deactivateTicket(eventData.id, ticketTypeIdString, ticketSubType, adjustedDayIndex);
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-deactivated'),
          severity: 'success'
        });
      } else if (type === 'delete') {
        await eventService.deleteTicket(eventData.id, ticketTypeIdString, ticketSubType, adjustedDayIndex);
        setSnackbar({
          open: true,
          message: t('edit-event.tickets/promo.snackbar.ticket-deleted'),
          severity: 'success'
        });
      }

      // Refresh-uj ceo tab - jednostavan pristup
      window.location.reload();
      
    } catch (error) {
      console.error('Error in confirm action:', error);
      
      // Parsiraj error poruku iz backend-a
      let errorMessage = error.message || t('edit-event.tickets/promo.snackbar.action-error');
      
      // Ako je error string koji sadrži JSON, pokušaj da ga parsiraj
      if (typeof error.message === 'string' && error.message.includes('{')) {
        try {
          const errorData = JSON.parse(error.message);
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch (parseError) {
          // Ako ne može da se parsira, koristi originalnu poruku
          console.warn('Could not parse error message:', parseError);
        }
      }
      
      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setConfirmDialog({ open: false, type: '', ticketType: '', ticketSubType: '', dayIndex: null, message: '' });
    }
  };

  // Funkcija za otkazivanje potvrde
  const handleConfirmCancel = () => {
    setConfirmDialog({ open: false, type: '', ticketType: '', ticketSubType: '', dayIndex: null, message: '' });
  };

  if (!eventData) {
    return <div>{t('edit-event.tickets/promo.loading')}</div>;
  }

  return (
    <div className="tickets-promo-container">
      {/* Header Section */}
      <div className="header-section">
        <h1 className="header-title">{t('edit-event.tickets/promo.main-header')}</h1>
        <p className="header-subtitle">
          {t('edit-event.tickets/promo.header-desc')}
        </p>

      </div>

      {/* Content Grid */}
      <div className="content-grid">
        {/* Left side - Active Tickets and Promo Codes */}
        <div className="active-items-section">
          {/* Tickets Section */}
          <div className="section-card">
            <div className="section-header">
              <TicketIcon className="section-icon" />
              <Typography variant="h5" className="section-title">
                {t('edit-event.tickets/promo.tickets.header')}
              </Typography>
            </div>
            <div className="tickets-expandable-container">
              {loadingTickets ? (
                <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                  {t('edit-event.tickets/promo.tickets.loading')}
                </Typography>
              ) : (
                tickets.map((ticket) => (
                  <Card key={ticket.id} className="ticket-type-card">
                    <CardContent className="ticket-type-content">
                      {/* Header sa tipom karte i toggle dugmetom */}
                      <div className="ticket-type-header">
                        <div className="ticket-type-info">
                          <Typography variant="h6" className="ticket-type-name">
                              {getTicketTypeDisplayName(ticket.tip)}
                            </Typography>
                          <Typography variant="body2" color="text.secondary" className="ticket-type-summary">
                            {t('edit-event.tickets/promo.tickets.total')}: {ticket.kolicina} {t('edit-event.tickets/promo.tickets.qty')}, {ticket.brKupljenihKarata || 0} {t('edit-event.tickets/promo.tickets.purchased')}
                          </Typography>
                        </div>
                        <div className="ticket-type-actions">
                            <IconButton
                              size="small"
                            onClick={() => handleToggleTicketType(ticket.tip)}
                            className="expand-button"
                            >
                            {isTicketTypeExpanded(ticket.tip) ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                            </IconButton>
                          </div>
                        </div>

                      {/* Expandable sadržaj */}
                      <Collapse in={isTicketTypeExpanded(ticket.tip)}>
                        <div className="ticket-details-expanded">
                          {/* Za jednodnevne događaje, prikaži samo jednu karticu */}
                          {isSingleDayEvent() ? (
                            <div className="ticket-single-section">
                              
                              {/* Ako postoje dnevne karte, prikaži prvu */}
                              {ticket.daily && ticket.daily.length > 0 ? (
                                <div className="ticket-single-content">
                                  <div className="ticket-single-header">
                                    <Typography variant="subtitle1" fontWeight="600" color="primary">
                                      {t('edit-event.tickets/promo.tickets.event-ticket')}
                                    </Typography>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <IconButton
                                        size="small"
                                        className="ticket-edit-button"
                                        onClick={() => handleEditClick('ticket', { ...ticket, isDaily: true, dailyIndex: 0, dailyTicket: ticket.daily[0] })}
                                        disabled={isEventFinished()}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed'
                                          }
                                        }}
                                      >
                                        <EditIcon />
                                      </IconButton>
                                      <IconButton
                                        size="small"
                                        className="ticket-toggle-button"
                                        onClick={() => handleToggleTicketConfirm(ticket.tip, 'daily', 0)}
                                        disabled={isEventFinished()}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed'
                                          },
                                          color: (ticket.daily[0]?.aktivna ?? true) ? 'success.main' : 'warning.main'
                                        }}
                                        title={(ticket.daily[0]?.aktivna ?? true) ? 
                                          t('edit-event.tickets/promo.tickets.deactivate') :
                                          t('edit-event.tickets/promo.tickets.activate')
                                        }
                                      >
                                        {(ticket.daily[0]?.aktivna ?? true) ? <CheckCircleIcon /> : <DeactivateIcon />}
                                      </IconButton>
                                      <IconButton
                                        size="small"
                                        className="ticket-delete-button"
                                        onClick={() => handleDeleteTicketConfirm(ticket.tip, 'daily', 0)}
                                        disabled={isEventFinished() || (ticket.daily[0].brKupljenihKarata > 0)}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed'
                                          },
                                          color: 'error.main'
                                        }}
                                        title={ticket.daily[0].brKupljenihKarata > 0 
                                          ? t('edit-event.tickets/promo.tickets.cannot-delete-sold') 
                                          : t('edit-event.tickets/promo.tickets.delete')
                                        }
                                      >
                                        <DeleteIcon />
                                      </IconButton>
                                    </div>
                                  </div>
                                  
                                  <div className="ticket-single-stats">
                                    <Typography variant="body2" color="text.secondary">
                                      {t('edit-event.tickets/promo.tickets.price')}: {ticket.daily[0].cena || ticket.cena} {t('edit-event.tickets/promo.tickets.rsd')}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {t('edit-event.tickets/promo.tickets.quantity')}: {ticket.daily[0].kolicina} {t('edit-event.tickets/promo.tickets.qty')}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {t('edit-event.tickets/promo.tickets.Purchased')}: {ticket.daily[0].brKupljenihKarata || 0} {t('edit-event.tickets/promo.tickets.qty')}
                                    </Typography>
                                  </div>
                                  
                                  <LinearProgress 
                                    variant="determinate" 
                                    value={calculateProgress(ticket.daily[0].brKupljenihKarata || 0, ticket.daily[0].kolicina)}
                                    className="ticket-progress"
                                  />
                                  
                                  <Typography variant="caption" color="text.secondary">
                                    {calculateProgress(ticket.daily[0].brKupljenihKarata || 0, ticket.daily[0].kolicina).toFixed(1)}% {t('edit-event.tickets/promo.tickets.sold')}
                                  </Typography>
                                </div>
                              ) : (
                                /* Ako ne postoje dnevne karte, prikaži "+" dugme */
                                <div className="ticket-single-section">
                                  <Card className="daily-ticket-card add-ticket-card">
                                    <CardContent className="daily-ticket-content add-ticket-content">
                                      <Button
                                        variant="outlined"
                                        color="primary"
                                        size="large"
                                        onClick={() => handleCreateDailyTicketForDay(ticket.tip, 1, formatDateToYYYYMMDD(new Date(eventData.datumOd)))}
                                        className="add-daily-ticket-button"
                                        disabled={isEventFinished()}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed',
                                            backgroundColor: '#f3f4f6',
                                            color: '#9ca3af',
                                            borderColor: '#d1d5db'
                                          }
                                        }}
                                      >
                                        <AddIcon />
                                        <Typography variant="body2" className="add-ticket-text">
                                          {t('edit-event.tickets/promo.tickets.add-ticket')}
                                        </Typography>
                                      </Button>
                                      <Typography variant="caption" color="text.secondary" className="add-ticket-date">
                                        {t('edit-event.tickets/promo.tickets.create-ticket')}
                                      </Typography>
                                    </CardContent>
                                  </Card>
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Za višednevne događaje, prikaži bundle + dnevne karte kao pre */
                            <>
                              {/* BUNDLE karta */}
                              {ticket.bundle && (
                                <div className="ticket-bundle-section">
                                  <div className="ticket-bundle-header">
                                    <Typography variant="subtitle1" fontWeight="600" color="primary">
                                      {t('edit-event.tickets/promo.tickets.bundle-ticket')}
                                    </Typography>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <IconButton
                                        size="small"
                                        className="ticket-edit-button"
                                        onClick={() => handleEditClick('ticket', { ...ticket, isBundle: true })}
                                        disabled={isEventFinished()}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed'
                                          }
                                        }}
                                      >
                                        <EditIcon />
                                      </IconButton>
                                      {(ticket.bundle?.aktivna ?? true) ? (
                                        <IconButton
                                          size="small"
                                          className="ticket-deactivate-button"
                                          onClick={() => handleDeactivateTicketConfirm(ticket.tip, 'bundle')}
                                          disabled={isEventFinished()}
                                          sx={{
                                            '&:disabled': {
                                              opacity: 0.5,
                                              cursor: 'not-allowed'
                                            },
                                            color: 'warning.main'
                                          }}
                                          title={t('edit-event.tickets/promo.tickets.deactivate')}
                                        >
                                          <DeactivateIcon />
                                        </IconButton>
                                      ) : (
                                        <IconButton
                                          size="small"
                                          className="ticket-activate-button"
                                          onClick={() => handleActivateTicketConfirm(ticket.tip, 'bundle')}
                                          disabled={isEventFinished()}
                                          sx={{
                                            '&:disabled': {
                                              opacity: 0.5,
                                              cursor: 'not-allowed'
                                            },
                                            color: 'success.main'
                                          }}
                                          title={t('edit-event.tickets/promo.tickets.activate')}
                                        >
                                          <ActiveIcon />
                                        </IconButton>
                                      )}
                                      {(ticket.bundle?.aktivna ?? true) && (
                                        <IconButton
                                          size="small"
                                          className="ticket-delete-button"
                                          onClick={() => handleDeleteTicketConfirm(ticket.tip, 'bundle')}
                                          disabled={isEventFinished() || (ticket.bundle.brKupljenihKarata > 0)}
                                          sx={{
                                            '&:disabled': {
                                              opacity: 0.5,
                                              cursor: 'not-allowed'
                                            },
                                            color: 'error.main'
                                          }}
                                          title={ticket.bundle.brKupljenihKarata > 0 
                                            ? t('edit-event.tickets/promo.tickets.cannot-delete-sold') 
                                            : t('edit-event.tickets/promo.tickets.delete')
                                          }
                                        >
                                          <DeleteIcon />
                                        </IconButton>
                                      )}
                                    </div>
                                  </div>
                                  <div className="ticket-bundle-content">
                                    <div className="ticket-bundle-stats">
                                      <Typography variant="body2" color="text.secondary">
                                        {t('edit-event.tickets/promo.tickets.price')}: {ticket.bundle.cena || ticket.cena} {t('edit-event.tickets/promo.tickets.rsd')}
                                      </Typography>
                                      <Typography variant="body2" color="text.secondary">
                                        {t('edit-event.tickets/promo.tickets.quantity')}: {ticket.bundle.kolicina} {t('edit-event.tickets/promo.tickets.qty')}
                                      </Typography>
                                      <Typography variant="body2" color="text.secondary">
                                        {t('edit-event.tickets/promo.tickets.Purchased')}: {ticket.bundle.brKupljenihKarata || 0} {t('edit-event.tickets/promo.tickets.qty')}
                                      </Typography>
                                    </div>
                                    <LinearProgress 
                                      variant="determinate" 
                                      value={calculateProgress(ticket.bundle.brKupljenihKarata || 0, ticket.bundle.kolicina)}
                                      className="ticket-progress"
                                    />
                                    <Typography variant="caption" color="text.secondary">
                                      {calculateProgress(ticket.bundle.brKupljenihKarata || 0, ticket.bundle.kolicina).toFixed(1)}% {t('edit-event.tickets/promo.tickets.sold')}
                                    </Typography>
                                  </div>
                                </div>
                              )}

                              {/* "+" dugme za BUNDLE karticu ako ne postoji */}
                              {!ticket.bundle && (
                                <div className="ticket-bundle-section">
                                  <Card className="daily-ticket-card add-ticket-card">
                                    <CardContent className="daily-ticket-content add-ticket-content">
                                      <Button
                                        variant="outlined"
                                        color="primary"
                                        size="large"
                                        onClick={() => handleCreateBundleTicket(ticket.tip)}
                                        className="add-daily-ticket-button"
                                        disabled={isEventFinished()}
                                        sx={{
                                          '&:disabled': {
                                            opacity: 0.5,
                                            cursor: 'not-allowed',
                                            backgroundColor: '#f3f4f6',
                                            color: '#9ca3af',
                                            borderColor: '#d1d5db'
                                          }
                                        }}
                                      >
                                        <AddIcon />
                                        <Typography variant="body2" className="add-ticket-text">
                                          {t('edit-event.tickets/promo.tickets.add-bundle-ticket')}
                                        </Typography>
                                      </Button>
                                      <Typography variant="caption" color="text.secondary" className="add-ticket-date">
                                        {t('edit-event.tickets/promo.tickets.create-bundle-ticket')}
                                      </Typography>
                                    </CardContent>
                                  </Card>
                                </div>
                              )}

                              {/* Dnevne karte */}
                              <div className="ticket-daily-section">
                                <Typography variant="subtitle1" fontWeight="600" color="secondary" className="daily-tickets-title">
                                  {t('edit-event.tickets/promo.tickets.daily-tickets')}
                                </Typography>
                                <div className="daily-tickets-grid">
                                  {generateEventDates(eventData).map((date, dayIndex) => {
                                    const dateString = formatDateToYYYYMMDD(date);
                                    // Pronađi postojeću dnevnu kartu u eventData.tipoviUlaznica
                                    const existingTicketType = eventData.tipoviUlaznica.find(t => t.tip === ticket.tip);
                                    const existingDailyTicket = existingTicketType?.dnevneKarte?.find(dt => dt.datum === dateString);
                                    
                                    if (existingDailyTicket) {
                                      // Prikaži postojeću karticu
                                      return (
                                        <Card key={dayIndex} className="daily-ticket-card">
                                          <CardContent className="daily-ticket-content">
                                            <div className="daily-ticket-header">
                                              <Typography variant="body2" fontWeight="600">
                                                {t('edit-event.tickets/promo.tickets.day')} {dayIndex + 1} ({formatTicketDate(dateString)})
                                              </Typography>
                                              <div style={{ display: 'flex', gap: '8px' }}>
                                                <IconButton
                                                  size="small"
                                                  className="ticket-edit-button"
                                                  onClick={() => handleEditClick('ticket', { ...ticket, isDaily: true, dailyIndex: dayIndex, dailyTicket: existingDailyTicket })}
                                                  disabled={isEventFinished()}
                                                  sx={{
                                                    '&:disabled': {
                                                      opacity: 0.5,
                                                      cursor: 'not-allowed'
                                                    }
                                                  }}
                                                >
                                                  <EditIcon />
                                                </IconButton>
                                                {(existingDailyTicket?.aktivna ?? true) ? (
                                                  <IconButton
                                                    size="small"
                                                    className="ticket-deactivate-button"
                                                    onClick={() => handleDeactivateTicketConfirm(ticket.tip, 'daily', dayIndex)}
                                                    disabled={isEventFinished()}
                                                    sx={{
                                                      '&:disabled': {
                                                        opacity: 0.5,
                                                        cursor: 'not-allowed'
                                                      },
                                                      color: 'warning.main'
                                                    }}
                                                    title={t('edit-event.tickets/promo.tickets.deactivate')}
                                                  >
                                                    <DeactivateIcon />
                                                  </IconButton>
                                                ) : (
                                                  <IconButton
                                                    size="small"
                                                    className="ticket-activate-button"
                                                    onClick={() => handleActivateTicketConfirm(ticket.tip, 'daily', dayIndex)}
                                                    disabled={isEventFinished()}
                                                    sx={{
                                                      '&:disabled': {
                                                        opacity: 0.5,
                                                        cursor: 'not-allowed'
                                                      },
                                                      color: 'success.main'
                                                    }}
                                                    title={t('edit-event.tickets/promo.tickets.activate')}
                                                  >
                                                    <ActiveIcon />
                                                  </IconButton>
                                                )}
                                                {(existingDailyTicket?.aktivna ?? true) && (
                                                  <IconButton
                                                    size="small"
                                                    className="ticket-delete-button"
                                                    onClick={() => handleDeleteTicketConfirm(ticket.tip, 'daily', dayIndex)}
                                                    disabled={isEventFinished() || (existingDailyTicket.brKupljenihKarata > 0)}
                                                    sx={{
                                                      '&:disabled': {
                                                        opacity: 0.5,
                                                        cursor: 'not-allowed'
                                                      },
                                                      color: 'error.main'
                                                    }}
                                                    title={existingDailyTicket.brKupljenihKarata > 0 
                                                      ? t('edit-event.tickets/promo.tickets.cannot-delete-sold') 
                                                      : t('edit-event.tickets/promo.tickets.delete')
                                                    }
                                                  >
                                                    <DeleteIcon />
                                                  </IconButton>
                                                )}
                                              </div>
                                            </div>
                                            <div className="daily-ticket-stats">
                                              <Typography variant="body2" color="text.secondary">
                                                {t('edit-event.tickets/promo.tickets.price')}: {existingDailyTicket.cena} {t('edit-event.tickets/promo.tickets.rsd')}
                                              </Typography>
                                              <Typography variant="body2" color="text.secondary">
                                                {t('edit-event.tickets/promo.tickets.quantity')}: {existingDailyTicket.kolicina} {t('edit-event.tickets/promo.tickets.qty')}
                                              </Typography>
                                              <Typography variant="body2" color="text.secondary">
                                                {t('edit-event.tickets/promo.tickets.Purchased')}: {existingDailyTicket.brKupljenihKarata || 0} {t('edit-event.tickets/promo.tickets.qty')}
                                              </Typography>
                                            </div>
                                            <LinearProgress 
                                              variant="determinate" 
                                              value={calculateProgress(existingDailyTicket.brKupljenihKarata || 0, existingDailyTicket.kolicina)}
                                              className="ticket-progress"
                                            />
                                            <Typography variant="caption" color="text.secondary">
                                              {calculateProgress(existingDailyTicket.brKupljenihKarata || 0, existingDailyTicket.kolicina).toFixed(1)}% {t('edit-event.tickets/promo.tickets.sold')}
                                            </Typography>
                                          </CardContent>
                                        </Card>
                                      );
                                    } else {
                                      // Prikaži "+" dugme za kreiranje nove karte
                                      return (
                                        <Card key={dayIndex} className="daily-ticket-card add-ticket-card">
                                          <CardContent className="daily-ticket-content add-ticket-content">
                                            <Button
                                              variant="outlined"
                                              color="primary"
                                              size="large"
                                              onClick={() => handleCreateDailyTicketForDay(ticket.tip, dayIndex + 1, dateString)}
                                              className="add-daily-ticket-button"
                                              disabled={isEventFinished()}
                                              sx={{
                                                '&:disabled': {
                                                  opacity: 0.5,
                                                  cursor: 'not-allowed',
                                                  backgroundColor: '#f3f4f6',
                                                  color: '#9ca3af',
                                                  borderColor: '#d1d5db'
                                                }
                                              }}
                                            >
                                              <AddIcon />
                                              <Typography variant="body2" className="add-ticket-text">
                                                {t('edit-event.tickets/promo.tickets.add-ticket-for-day')} {dayIndex + 1}
                                              </Typography>
                                            </Button>
                                            <Typography variant="caption" color="text.secondary" className="add-ticket-date">
                                              {formatTicketDate(dateString)}
                                            </Typography>
                                          </CardContent>
                                        </Card>
                                      );
                                    }
                                  })}
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </Collapse>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Promo Codes Section */}
          <div className="section-card">
            <div className="section-header">
              <PromoIcon className="section-icon" />
              <Typography variant="h5" className="section-title">
                  {t('edit-event.tickets/promo.promo-codes.header')}
              </Typography>
            </div>
            <div className="items-grid">
              {promoCodes.map((promo) => (
                <Card key={promo.id} className="item-card promo-card">
                  <CardContent className="item-card-content">
                    <div className="item-header">
                      <div className="item-name-section">
                        <div className="item-name">
                          <Typography variant="h6" className="item-name">
                            {promo.naziv}
                          </Typography>
                          <IconButton
                            size="small"
                            className="izmeni-dugme"
                            onClick={() => handleEditClick('promo', promo)}
                            disabled={isEventFinished()}
                            sx={{
                              '&:disabled': {
                                opacity: 0.5,
                                cursor: 'not-allowed'
                              }
                            }}
                          >
                            <EditIcon />
                          </IconButton>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={promo.aktivan}
                                onChange={() => handleTogglePromoStatus(promo.id)}
                                color="primary"
                                size="small"
                                disabled={isEventFinished()}
                              />
                            }
                            label={promo.aktivan ? t('edit-event.tickets/promo.promo-codes.each-promo.active') : t('edit-event.tickets/promo.promo-codes.each-promo.inactive')}
                            className="status-switch"
                          />
                        </div>
                      </div>
                      <Chip 
                        label={`${promo.popust}${promo.tipPopusta === 'percent' ? '%' : ' RSD'}`}
                        color="secondary"
                        size="small"
                        className="discount-chip"
                      />
                    </div>
                    
                    <div className="item-details">
                      <div className="detail-row">
                        <TimeIcon className="detail-icon" />
                        <Typography variant="body2" className="detail-text">
                          {t('edit-event.tickets/promo.promo-codes.each-promo.valid-date')}: {formatDisplayDate(promo.datumDo)}
                        </Typography>
                      </div>
                      <div className="detail-row">
                        <PercentIcon className="detail-icon" />
                        <Typography variant="body2" className="detail-text">
                          {t('edit-event.tickets/promo.promo-codes.each-promo.usage')}: {promo.iskorisceno}/{promo.maxIskoriscenja}
                        </Typography>
                      </div>
                    </div>
                    
                    <LinearProgress 
                      variant="determinate" 
                      value={calculatePromoProgress(promo.iskorisceno, promo.maxIskoriscenja)}
                      className="progress-bar"
                    />
                    
                    <Typography variant="body2" className="progress-text">
                      {calculatePromoProgress(promo.iskorisceno, promo.maxIskoriscenja).toFixed(1)}% {t('edit-event.tickets/promo.promo-codes.each-promo.usage-percent')}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Right side - Create New Item */}
        <div className="create-section">
          <div className="section-card create-card">
            <div className="section-header">
              <AddIcon className="section-icon" />
              <Typography variant="h5" className="section-title">
                {t('edit-event.tickets/promo.add.header')}
              </Typography>
            </div>
            <div className="create-content">
              <Typography variant="body2" className="create-description">
                {t('edit-event.tickets/promo.add.desc')}
              </Typography>
              
              <ToggleButtonGroup
                value={createDialog.mode}
                exclusive
                onChange={handleCreateModeChange}
                className="mode-toggle"
              >
                <ToggleButton value="promo" className="toggle-button">
                  {t('edit-event.tickets/promo.add.promo-btn')}
                </ToggleButton>
                <ToggleButton value="ticket" className="toggle-button">
                  {t('edit-event.tickets/promo.add.ticket-btn')}
                </ToggleButton>
              </ToggleButtonGroup>
              
              <Button
                variant="contained"
                color="primary"
                onClick={handleCreateClick}
                disabled={isEventFinished()}
                sx={{
                  backgroundColor: '#4f46e5',
                  '&:hover': {
                    backgroundColor: '#3730a3'
                  },
                  '&:disabled': {
                    backgroundColor: '#f3f4f6',
                    color: '#9ca3af',
                    cursor: 'not-allowed',
                    borderColor: '#d1d5db',
                    '&:hover': {
                      backgroundColor: '#f3f4f6'
                    }
                  }
                }}
              >
                {getCreateButtonText()}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Screen Overlay for Free Events */}
      {/* Removed as per edit hint */}

      {/* Create Dialog */}
      <Dialog
        open={createDialog.open}
        onClose={handleCreateCancel}
        maxWidth="sm"
        fullWidth
        className="create-dialog"
      >
        <DialogTitle className="dialog-title">
          <div className="dialog-title-content">
            <div className="dialog-title-left">
              {createDialog.mode === 'promo' ? <PromoIcon className="dialog-icon" /> : <TicketIcon className="dialog-icon" />}
              <span>{t('edit-event.tickets/promo.add.create-new')} {createDialog.mode === 'promo' ? t('edit-event.tickets/promo.add.promo-code') : t('edit-event.tickets/promo.add.ticket')}</span>
            </div>
            <IconButton
              onClick={handleCreateCancel}
              className="close-button"
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent className="dialog-content">
          <div className="form-grid">
            {createDialog.mode === 'promo' ? (
              <>
                <TextField
                  multiline
                  minRows={1}
                  label={t('edit-event.tickets/promo.add.adding-promo.promo-name')}
                  value={createDialog.formData.naziv}
                  onChange={(e) => handleFormChange('naziv', e.target.value)}
                  fullWidth
                  className="form-field"
                  placeholder={t('edit-event.tickets/promo.add.adding-promo.promo-name-example')}
                  variant="outlined"
                />
                
                <TextField
                  label={t('edit-event.tickets/promo.add.adding-promo.promo-discount')}
                  value={createDialog.formData.popust}
                  onChange={(e) => handleFormChange('popust', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        {createDialog.formData.tipPopusta === 'percent' ? '%' : 'RSD'}
                      </InputAdornment>
                    ),
                  }}
                />
                
                <FormControl fullWidth className="form-field">
                  <InputLabel>{t('edit-event.tickets/promo.add.adding-promo.promo-type.label')}</InputLabel>
                  <Select
                    value={createDialog.formData.tipPopusta}
                    onChange={(e) => handleFormChange('tipPopusta', e.target.value)}
                    label="Tip popusta"
                    variant="outlined"
                  >
                    <MenuItem value="percent">{t('edit-event.tickets/promo.add.adding-promo.promo-type.percent')}</MenuItem>
                    <MenuItem value="fixed">{t('edit-event.tickets/promo.add.adding-promo.promo-type.cash')}</MenuItem>
                  </Select>
                </FormControl>
                
                <TextField
                  label={t('edit-event.tickets/promo.add.adding-promo.promo-limit-usage')}
                  value={createDialog.formData.maxIskoriscenja}
                  onChange={(e) => handleFormChange('maxIskoriscenja', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                />
                
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                  <DatePicker
                    label={t('edit-event.tickets/promo.add.adding-promo.promo-valid-date')}
                    value={createDialog.formData.datumDo}
                    onChange={(date) => handleFormChange('datumDo', date)}
                    format="dd.MM.yyyy"
                    minDate={new Date()}
                    slotProps={{ 
                      textField: { 
                        fullWidth: true,
                        className: 'form-field',
                        variant: 'outlined'
                      }
                    }}
                  />
                </LocalizationProvider>
              </>
            ) : (
              <>
                <FormControl fullWidth className="form-field">
                  <InputLabel>{t('edit-event.tickets/promo.add.adding-ticket.ticket-type.label')}</InputLabel>
                  <Select
                    value={createDialog.formData.tip}
                    onChange={(e) => handleFormChange('tip', e.target.value)}
                    label="Tip karte"
                    variant="outlined"
                    disabled={ticketTypes.length === 1 && ticketTypes[0] === 'CUSTOM'}
                  >
                    {ticketTypes.map((type) => (
                      <MenuItem key={type} value={type}>{getTicketTypeDisplayName(type)}</MenuItem>
                    ))}
                  </Select>
                  {ticketTypes.length === 1 && ticketTypes[0] === 'CUSTOM' && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                      {t('edit-event.tickets/promo.add.adding-ticket.all-predefined-created')}
                    </Typography>
                  )}
                </FormControl>

                {/* Custom ticket name field - prikaži samo ako je izabran CUSTOM tip */}
                {createDialog.formData.tip === 'CUSTOM' && (
                  <TextField
                    label={t('edit-event.tickets/promo.add.adding-ticket.custom-name')}
                    value={createDialog.formData.customTipName}
                    onChange={(e) => handleFormChange('customTipName', e.target.value)}
                    fullWidth
                    className="form-field"
                    variant="outlined"
                    placeholder={t('edit-event.tickets/promo.add.adding-ticket.custom-name-placeholder')}
                    error={createDialog.formData.customTipName.trim().length > 0 && !isValidCustomName(createDialog.formData.customTipName)}
                    helperText={
                      createDialog.formData.customTipName.trim().length > 0 && !isValidCustomName(createDialog.formData.customTipName)
                        ? t('edit-event.tickets/promo.add.adding-ticket.custom-name-error')
                        : `${createDialog.formData.customTipName.length}/30`
                    }
                    inputProps={{ maxLength: 30 }}
                  />
                )}

                {/* Za jednodnevne događaje, ne prikazujemo izbor tipa karte */}
                {!isSingleDayEvent() && (
                  <FormControl fullWidth className="form-field">
                    <InputLabel>{t('edit-event.tickets/promo.add.adding-ticket.ticket-type-text')}</InputLabel>
                    <Select
                      value={createDialog.formData.tipKarte}
                      onChange={(e) => handleFormChange('tipKarte', e.target.value)}
                      label="Tip karte"
                      variant="outlined"
                    >
                      <MenuItem value="bundle">{t('edit-event.tickets/promo.add.adding-ticket.bundle-ticket')}</MenuItem>
                      <MenuItem value="daily">{t('edit-event.tickets/promo.add.adding-ticket.daily-tickets')}</MenuItem>
                    </Select>
                  </FormControl>
                )}
                
                <TextField
                  label={t('edit-event.tickets/promo.add.adding-ticket.price')}
                  value={
                    createDialog.formData.tip === 'BESPLATNA' || 
                    (createDialog.formData.tip === 'CUSTOM' && createDialog.formData.customTipName.trim().toUpperCase() === 'BESPLATNA')
                      ? '0' 
                      : createDialog.formData.cena
                  }
                  onChange={(e) => handleFormChange('cena', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                  disabled={
                    createDialog.formData.tip === 'BESPLATNA' || 
                    (createDialog.formData.tip === 'CUSTOM' && createDialog.formData.customTipName.trim().toUpperCase() === 'BESPLATNA')
                  }
                />
                
                <TextField
                  label={isSingleDayEvent() ? t('edit-event.tickets/promo.add.adding-ticket.quantity') : (createDialog.formData.tipKarte === 'daily' ? t('edit-event.tickets/promo.add.adding-ticket.quantity-per-day') : t('edit-event.tickets/promo.add.adding-ticket.total-quantity'))}
                  value={createDialog.formData.kolicina}
                  onChange={(e) => handleFormChange('kolicina', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                  helperText={isSingleDayEvent() ? 
                    t('edit-event.tickets/promo.add.adding-ticket.single-day-helper') :
                    (createDialog.formData.tipKarte === 'daily' ? 
                      `${t('edit-event.tickets/promo.add.adding-ticket.total-created')} ${generateEventDates(eventData).length} ${t('edit-event.tickets/promo.add.adding-ticket.days')} × ${createDialog.formData.kolicina || 0} = ${(generateEventDates(eventData).length * (parseInt(createDialog.formData.kolicina) || 0))} ${t('edit-event.tickets/promo.add.adding-ticket.tickets')}` : 
                      t('edit-event.tickets/promo.add.adding-ticket.total-qty')
                    )
                  }
                />
              </>
            )}
          </div>
        </DialogContent>
        <DialogActions className="dialog-actions">
          {createDialog.error && (
            <div style={{ 
              color: '#dc2626', 
              fontSize: '0.875rem', 
              fontWeight: '600',
              marginBottom: '0.5rem',
              textAlign: 'center',
              width: '100%'
            }}>
              {createDialog.error}
            </div>
          )}
          <Button 
            onClick={handleCreateSubmit} 
            variant="contained"
            className="submit-button"
            disabled={!isFormValid()}
          >
            {t('edit-event.tickets/promo.add.adding-ticket.create-btn')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={editDialog.open}
        onClose={handleEditCancel}
        maxWidth="sm"
        fullWidth
        className="edit-dialog"
      >
        <DialogTitle className="dialog-title">
          <div className="dialog-title-content">
            <div className="dialog-title-left">
              {editDialog.type === 'promo' ? <PromoIcon className="dialog-icon" /> : <TicketIcon className="dialog-icon" />}
              <span>{t('edit-event.tickets/promo.edit')} {editDialog.type === 'promo' ? t('edit-event.tickets/promo.promo-code') : t('edit-event.tickets/promo.ticket')}</span>
            </div>
            <IconButton
              onClick={handleEditCancel}
              className="close-button"
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent className="dialog-content">
          <div className="form-grid">
            {editDialog.type === 'promo' ? (
              <>
                <TextField
                  multiline
                  maxRows={1}
                  label={t('edit-event.tickets/promo.editing-promo.promo-name')}
                  value={editDialog.formData.naziv}
                  onChange={(e) => handleEditFormChange('naziv', e.target.value)}
                  fullWidth
                  className="form-field"
                  variant="outlined"
                />
                
                <TextField
                  label={t('edit-event.tickets/promo.editing-promo.promo-discount')}
                  value={editDialog.formData.popust}
                  onChange={(e) => handleEditFormChange('popust', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        {editDialog.formData.tipPopusta === 'percent' ? '%' : 'RSD'}
                      </InputAdornment>
                    ),
                  }}
                />
                
                <FormControl fullWidth className="form-field">
                  <InputLabel>{t('edit-event.tickets/promo.editing-promo.promo-type.label')}</InputLabel>
                  <Select
                    value={editDialog.formData.tipPopusta}
                    onChange={(e) => handleEditFormChange('tipPopusta', e.target.value)}
                    label="Tip popusta"
                    variant="outlined"
                  >
                    <MenuItem value="percent">{t('edit-event.tickets/promo.editing-promo.promo-type.percent')}</MenuItem>
                    <MenuItem value="fixed">{t('edit-event.tickets/promo.editing-promo.promo-type.cash')}</MenuItem>
                  </Select>
                </FormControl>
                
                <TextField
                  label={t('edit-event.tickets/promo.editing-promo.promo-limit-usage')}
                  value={editDialog.formData.maxIskoriscenja}
                  onChange={(e) => handleEditFormChange('maxIskoriscenja', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                />
                
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                  <DatePicker
                    label={t('edit-event.tickets/promo.editing-promo.promo-valid-date')}
                    value={editDialog.formData.datumDo}
                    onChange={(date) => handleEditFormChange('datumDo', date)}
                    format="dd.MM.yyyy"
                    minDate={new Date()}
                    slotProps={{ 
                      textField: { 
                        fullWidth: true,
                        className: 'form-field',
                        variant: 'outlined'
                      }
                    }}
                  />
                </LocalizationProvider>
                
                <FormControlLabel
                  control={
                    <Switch
                      checked={editDialog.formData.aktivan}
                      onChange={(e) => handleEditFormChange('aktivan', e.target.checked)}
                      color="primary"
                    />
                  }
                  label={t('edit-event.tickets/promo.editing-promo.active')}
                  className="form-field"
                />
              </>
            ) : (
              <>
                <TextField
                  multiline
                  maxRows={1}
                  label={t('edit-event.tickets/promo.editing-ticket.ticket-type.label')}
                  value={editDialog.formData.tip}
                  fullWidth
                  className="form-field"
                  variant="outlined"
                  disabled
                />
                
                <TextField
                  label={t('edit-event.tickets/promo.editing-ticket.price')}
                  value={editDialog.formData.tip === 'BESPLATNA' ? '0' : editDialog.formData.cena}
                  onChange={(e) => handleEditFormChange('cena', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                  disabled={editDialog.formData.tip === 'BESPLATNA'}
                />
                
                <TextField
                  label={t('edit-event.tickets/promo.editing-ticket.quantity')}
                  value={editDialog.formData.kolicina}
                  onChange={(e) => handleEditFormChange('kolicina', e.target.value)}
                  fullWidth
                  className="form-field"
                  type="number"
                  variant="outlined"
                />
              </>
            )}
          </div>
        </DialogContent>
        <DialogActions className="dialog-actions">
          <Button 
            onClick={handleEditSubmit} 
            variant="contained"
            className="submit-button"
          >
            {t('edit-event.tickets/promo.editing-ticket.save-btn')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dijalog za potvrdu deaktivacije/brisanja */}
      <Dialog 
        open={confirmDialog.open} 
        onClose={handleConfirmCancel}
        className="confirm-dialog"
      >
        <DialogTitle>
          {confirmDialog.type === 'activate' 
            ? t('edit-event.tickets/promo.confirm.activate-title')
            : confirmDialog.type === 'deactivate' 
            ? t('edit-event.tickets/promo.confirm.deactivate-title')
            : t('edit-event.tickets/promo.confirm.delete-title')
          }
        </DialogTitle>
        <DialogContent>
          <Typography>
            {confirmDialog.message}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={handleConfirmCancel}
            variant="outlined"
          >
            {t('edit-event.tickets/promo.confirm.cancel')}
          </Button>
          <Button 
            onClick={handleConfirmAction}
            variant="contained"
            color={confirmDialog.type === 'activate' ? 'success' : confirmDialog.type === 'deactivate' ? 'warning' : 'error'}
            sx={{ ml: 1 }}
          >
            {confirmDialog.type === 'activate' 
              ? t('edit-event.tickets/promo.confirm.activate-confirm')
              : confirmDialog.type === 'deactivate' 
              ? t('edit-event.tickets/promo.confirm.deactivate-confirm')
              : t('edit-event.tickets/promo.confirm.delete-confirm')
            }
          </Button>
        </DialogActions>
      </Dialog>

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
    </div>
  );
};

export default TicketsPromoTab; 