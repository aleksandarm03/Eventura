import React, { useState, useEffect } from 'react';
import { Box, Stepper, Step, StepLabel, Button, Typography, Paper, StepConnector, Slide, Dialog, DialogTitle, DialogContent, DialogActions, DialogContentText, IconButton } from '@mui/material';
import EventBasicInfo from './EventBasicInfo';
import EventDetails from './EventDetails';
import EventTickets from './EventTickets';
import EventReview from './EventReview';
import InfoIcon from '@mui/icons-material/Info';
import EventIcon from '@mui/icons-material/Event';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import PreviewIcon from '@mui/icons-material/Visibility';
import WarningIcon from '@mui/icons-material/Warning';

import { styled } from '@mui/material/styles';

import { useTranslation } from "react-i18next"
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useBlocker } from 'react-router-dom';
import { eventService} from '../services/eventService';
import ModernExitDialog from './ExitDialog';

import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';


// Funkcija za izdvajanje grada iz adrese
const extractCityFromAddress = (address) => {
  if (!address) return '';
  
  // Pokušaj da izvučeš grad iz adrese
  // Različiti formati adresa
  const patterns = [
    /,\s*([^,]+?)(?:\s*,\s*[^,]+)?$/, // Poslednji deo pre zareza
    /^([^,]+?)\s*,\s*[^,]+$/, // Prvi deo nakon zareza
    /^([^,]+?)\s*$/, // Samo jedan deoimage.png
  ];
  
  for (const pattern of patterns) {
    const match = address.match(pattern);
    if (match && match[1]) {
      const city = match[1].trim();
      // Ukloni brojeve i specijalne karaktere na početku
      const cleanCity = city.replace(/^[\d\s\-\.]+/, '').trim();
      if (cleanCity && cleanCity.length > 2) {
        return cleanCity;
      }
    }
  }
  
  // Ako nema zareza, uzmi prvi deo
  const parts = address.split(/\s+/);
  if (parts.length > 0) {
    return parts[0].trim();
  }
  
  return '';
};

const stepIcons = [
  <InfoIcon />, <EventIcon />, <ConfirmationNumberIcon />, <PreviewIcon />
];

const initialForm = {
  naziv: '',
  opis: '',
  kategorija: '',
  dobavljaciKategorije: [],
  slike: [],
  bannerImageIndex: null, // Index glavne slike (banner)
  datumOd: '',
  datumDo: '',
  vremePocetka: '',
  grad: '', // Novo polje za grad
  adresa: '', // Polje za ulicu/lokaciju
  lokacija: '',
  tipoviUlaznica: [],
};

const LOCAL_STORAGE_KEY = 'eventura_create_event_form';

const ColorConnector = styled(StepConnector)(({ theme }) => ({
  '& .MuiStepConnector-line': {
    borderTopWidth: 3,
    borderRadius: 1,
    transition: 'border-color 0.3s',
    borderColor: '#bdbdbd',
  },
  '&.Mui-completed .MuiStepConnector-line': {
    borderColor: '#1976d2',
  },
  '&.Mui-active .MuiStepConnector-line': {
    borderColor: '#1976d2',
  },
}));

function StepIconComponent(props) {
  const { active, completed, icon } = props;
  const color = active || completed ? '#1976d2' : '#bdbdbd';
  return React.cloneElement(stepIcons[icon - 1], { style: { color, fontSize: 28 } });
}

export default function CreateEventForm() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [noTickets, setNoTickets] = useState(false);
  const [slideDirection, setSlideDirection] = useState('left');
  const [slideKey, setSlideKey] = useState(0);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  
  const [openSuccessModal, setOpenSuccessModal] = useState(false);

  const { t } = useTranslation()

  const steps = [
    t('create_event.form.steps.basic_info'),
    t('create_event.form.steps.details'),
    t('create_event.form.steps.tickets'),
    t('create_event.form.steps.overview'),
  ];

  // Funkcija za konverziju tipova karata iz baze u prikazne nazive
  const getTicketTypeDisplayName = (ticketTypeFromDB) => {
    const ticketTypeMap = {
      'BESPLATNA': t('create_event.form.tickets.ticket_types.free'),
      'REGULAR': t('create_event.form.tickets.ticket_types.regular'),
      'VIP': t('create_event.form.tickets.ticket_types.vip')
    };
    
    return ticketTypeMap[ticketTypeFromDB] || ticketTypeFromDB;
  };



  // Učitavanje podataka iz localStorage-a
  useEffect(() => {
    const savedForm = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedForm) {
      setForm(JSON.parse(savedForm));
    }
    
    // Učitaj noTickets state
    const savedNoTickets = localStorage.getItem('eventura_no_tickets');
    if (savedNoTickets) {
      setNoTickets(JSON.parse(savedNoTickets));
    }
    
    // Scroll to top kada se komponenta učita
    window.scrollTo(0, 0);
  }, []);

  // Čuvanje forme u localStorage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  // Čuvanje noTickets state-a u localStorage
  useEffect(() => {
    localStorage.setItem('eventura_no_tickets', JSON.stringify(noTickets));
  }, [noTickets]);



  // Provera da li ima nesave-ovanih promena
  const hasUnsavedChanges = JSON.stringify(form) !== JSON.stringify(initialForm) || noTickets !== false;

  // useBlocker hook za sprečavanje navigacije
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => {
      // Ne blokiraj navigaciju ako se događaj kreira ili ako nema nesave-ovanih promena
      return hasUnsavedChanges && !isCreatingEvent && currentLocation.pathname !== nextLocation.pathname;
    }
  );

  // Ako je blocker aktivan, prikaži modal
  useEffect(() => {
    if (blocker.state === "blocked") {
      setShowExitDialog(true);
      setPendingNavigation(() => blocker.proceed);
    }
  }, [blocker]);

  // Event listener za beforeunload (refresh stranice)
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    if (hasUnsavedChanges) {
      window.addEventListener('beforeunload', handleBeforeUnload);
    }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const handleNext = () => {
    if (!validateStep(activeStep)) return;
    setSlideDirection('left');
    setSlideKey(slideKey + 1);
    // Scroll to top when navigating forward
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
    
    // Ako je checkbox označen i trenutno smo na koraku 1 (detalji), preskoči korak 2 (ulaznice)
    if (noTickets && activeStep === 1) {
      setTimeout(() => {
        setActiveStep(3); // Preskoči na korak 3 (pregled)
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
      }, 400);
    } else {
      setTimeout(() => {
        setActiveStep((prev) => prev + 1);
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
      }, 400);
    }
  };
  const handleBack = () => {
    setSlideDirection('right');
    setSlideKey(slideKey + 1);
    // Scroll to top when navigating backward
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
    
    // Ako je checkbox označen i trenutno smo na koraku 3 (pregled), vrati se na korak 1 (detalji)
    if (noTickets && activeStep === 3) {
      setTimeout(() => {
        setActiveStep(1);
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
      }, 400);
    } else {
      setTimeout(() => {
        setActiveStep((prev) => prev - 1);
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, 0); }
      }, 400);
    }
  };
  const handleChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const handleTicketsChange = (tickets) => setForm((prev) => ({ ...prev, tipoviUlaznica: tickets }));
  
  // Funkcije za rukovanje custom exit modal-om
  const handleExitCheck = () => {
    if (hasUnsavedChanges) {
      setShowExitDialog(true);
      setPendingNavigation(() => () => navigate('/organizer-dashboard'));
    } else {
      navigate('/organizer-dashboard');
    }
  };

  const handleConfirmExit = () => {
    // Resetuj formu
    setForm(initialForm);
    setNoTickets(false);
    setActiveStep(0);
    setIsCreatingEvent(false); // Resetuj flag
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem('eventura_no_tickets');
    
    // Zatvori modal
    setShowExitDialog(false);
    setPendingNavigation(null);
    
    // Izvrši navigaciju
    if (pendingNavigation) {
      pendingNavigation();
    }
  };

  const handleCancelExit = () => {
    setShowExitDialog(false);
    setPendingNavigation(null);
  };
  const handleImagesChange = (files) => {
    setForm((prev) => {
      // Resetuj banner index ako je veći od broja slika ili ako nema slika
      let newBannerIndex = prev.bannerImageIndex;
      if (files.length === 0) {
        newBannerIndex = null;
      } else if (prev.bannerImageIndex !== null && prev.bannerImageIndex >= files.length) {
        newBannerIndex = null;
      }
      
      return { 
        ...prev, 
        slike: files,
        bannerImageIndex: newBannerIndex
      };
    });
  };

  const validateStep = (step) => {
    let valid = true;
    let newErrors = {};
    if (step === 0) {
      if (!form.naziv) { newErrors.naziv = t('create_event.form.error_list.name_required'); valid = false; }
      if (!form.kategorija) { newErrors.kategorija = t('create_event.form.error_list.category_required'); valid = false; }
      if (!form.opis) { newErrors.opis = t('create_event.form.error_list.desc_required'); valid = false; }
    }
    if (step === 1) {
      if (!form.datumOd) { newErrors.datumOd = t('create_event.form.error_list.start_date_required'); valid = false; }
      if (!form.datumDo) { newErrors.datumDo = t('create_event.form.error_list.end_date_required'); valid = false; }
      if (!form.vremePocetka) { newErrors.vremePocetka = t('create_event.form.error_list.time_required'); valid = false; }
      if (!form.adresa) { newErrors.lokacija = t('create_event.form.error_list.location_required'); valid = false; }
      if (!form.grad) { newErrors.grad = t('create_event.form.error_list.city_required'); valid = false; }
      // Uklonjena provera kapaciteta
      if (form.datumOd) {
        const today = new Date();
        const startDate = new Date(form.datumOd);
        today.setHours(0,0,0,0);
        startDate.setHours(0,0,0,0);
        if (startDate < today) {
          newErrors.datumOd = t('create_event.form.error_list.start_date_past_error'); valid = false;
        }
      }
      if (form.datumOd && form.datumDo && form.datumDo < form.datumOd) {
        newErrors.datumDo = t('create_event.form.error_list.end_date_before_start_date_error'); valid = false;
      }
      if (form.datumOd) {
        const today = new Date();
        const startDate = new Date(form.datumOd);
        if (
          startDate.toDateString() === today.toDateString() &&
          form.vremePocetka
        ) {
          const [h, m] = form.vremePocetka.split(':');
          const formTime = new Date();
          formTime.setHours(Number(h), Number(m), 0, 0);
          if (formTime < today) {
            newErrors.vremePocetka = t('create_event.form.error_list.time_past_error'); valid = false;
          }
        }
      }
    }
    if (step === 2) {
      // Preskoči validaciju ulaznica ako se neće prodavati
      if (!noTickets) {
        if (!form.tipoviUlaznica.length) {
          newErrors.tipoviUlaznica = t('create_event.form.error_list.ticket_type_required');
          valid = false;
        }
        
        // Provera za negativne vrednosti (bez provere kapaciteta)
        form.tipoviUlaznica.forEach((ticketType) => {
          let hasValidTickets = false;
          
          // Provera BUNDLE karte
          if (ticketType.bundleKarta) {
            if (ticketType.bundleKarta.kolicina && parseInt(ticketType.bundleKarta.kolicina) > 0) {
              hasValidTickets = true;
              
              // Provera za negativan broj karata
              if (parseInt(ticketType.bundleKarta.kolicina) < 0) {
                newErrors[`ulaznica_${ticketType.tip}_bundle`] = 'Broj bundle karata ne može biti negativan';
                valid = false;
              }
              
              // Provera za negativnu cenu (osim za besplatne karte)
              if (ticketType.tip !== 'BESPLATNA' && ticketType.bundleKarta.cena && parseFloat(ticketType.bundleKarta.cena) < 0) {
                newErrors[`ulaznica_${ticketType.tip}_bundle`] = 'Cena bundle karte ne može biti negativna';
                valid = false;
              }
            }
          }
          
          // Provera dnevnih karata
          if (ticketType.dnevneKarte && ticketType.dnevneKarte.length > 0) {
            ticketType.dnevneKarte.forEach((dk, index) => {
              if (dk.kolicina && parseInt(dk.kolicina) > 0) {
                hasValidTickets = true;
                
                // Provera za negativan broj karata
                if (parseInt(dk.kolicina) < 0) {
                  newErrors[`ulaznica_${ticketType.tip}_day_${dk.dan}`] = `Broj karata za dan ${dk.dan} ne može biti negativan`;
                  valid = false;
                }
                
                // Provera za negativnu cenu (osim za besplatne karte)
                if (ticketType.tip !== 'BESPLATNA' && dk.cena && parseFloat(dk.cena) < 0) {
                  newErrors[`ulaznica_${ticketType.tip}_day_${dk.dan}`] = `Cena za dan ${dk.dan} ne može biti negativna`;
                  valid = false;
                }
              }
            });
          }
          
          // Provera da li tip ima bar jednu validnu kartu
          if (!hasValidTickets) {
            // Za custom tipove, koristi direktno naziv, a za standardne koristi display name
            const isStandardType = ['BESPLATNA', 'REGULAR', 'VIP'].includes(ticketType.tip);
            const displayName = isStandardType 
              ? getTicketTypeDisplayName(ticketType.tip)
              : ticketType.tip; // Za custom tipove, koristi naziv direktno
            newErrors[`ulaznica_${ticketType.tip}`] = `${t('create_event.form.tickets.snackbar.enter-data')} ${displayName} ${t('create_event.form.tickets.snackbar.type')}`;
            valid = false;
          }
        });
        
        // Uklonjena provera kapaciteta
      }
    }
    setErrors(newErrors);
    return valid;
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Funkcija za generisanje dana na osnovu datumOd i datumDo
  const generateDays = (datumOd, datumDo, vremePocetka) => {
    if (!datumOd || !datumDo) return [];
    
    // Konvertujemo datume u yyyy-mm-dd format za pravilno kreiranje Date objekta
    const convertDate = (dateStr) => {
      if (!dateStr || typeof dateStr !== 'string') return '';
      
      // Ako je već u YYYY-MM-DD formatu, vratimo ga kako jeste
      if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return dateStr;
      }
      
      // Ako je u DD.MM.YYYY formatu, konvertujemo
      const parts = dateStr.split('.');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        if (day && month && year) {
          return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        }
      }
      
      return '';
    };
    
    const startDate = new Date(convertDate(datumOd));
    const endDate = new Date(convertDate(datumDo));
    const days = [];
    
    // Iteriramo kroz sve dane od početka do kraja (uključujući i kraj)
    for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
      const currentDate = new Date(date);
      const isFirstDay = currentDate.getTime() === startDate.getTime();
      
      // Formatiranje datuma u yyyy-mm-dd format za bazu
      const formattedDate = currentDate.toISOString().split('T')[0];
      
      days.push({
        datum: formattedDate,
        vremePocetka: isFirstDay ? vremePocetka : '',
        opis: '',
        naziv: ''
      });
    }
    
    return days;
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      setSubmitError('');
      setIsCreatingEvent(true); // Postavi flag da se događaj kreira

      // Konvertujemo datume iz yyyy-mm-dd u yyyy-mm-dd format (već su u pravom formatu)
      const convertDateForBackend = (dateStr) => {
        if (!dateStr || typeof dateStr !== 'string') return '';
        
        // Ako je već u YYYY-MM-DD formatu, vratimo ga kako jeste
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          return dateStr;
        }
        
        // Ako je u DD.MM.YYYY formatu, konvertujemo
        const parts = dateStr.split('.');
        if (parts.length === 3) {
          const [day, month, year] = parts;
          if (day && month && year) {
            return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        }
        
        return '';
      };

      // Funkcija za konvertovanje slike u base64
      const convertImageToBase64 = (file) => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            // Uklanjamo "data:image/jpeg;base64," prefix jer backend očekuje čist base64
            const base64 = reader.result.split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };
      
      // Generisanje dana na osnovu datumOd i datumDo
      const dani = generateDays(form.datumOd, form.datumDo, form.vremePocetka);
      

      
      // Provera da li su datumi ispravno konvertovani
      const convertedDatumOd = convertDateForBackend(form.datumOd);
      const convertedDatumDo = convertDateForBackend(form.datumDo);
      
      if (!convertedDatumOd || !convertedDatumDo) {
        throw new Error('Datumi nisu ispravno uneti. Molimo unesite datume u formatu DD.MM.YYYY');
      }

      // Konvertovanje slika u base64
      const base64Images = [];
      if (form.slike && form.slike.length > 0) {
        for (let i = 0; i < form.slike.length; i++) {
          try {
            const base64 = await convertImageToBase64(form.slike[i]);
            const isBanner = form.bannerImageIndex === i;
            base64Images.push({
              Base64: base64,  // Velika slova za C# konvencije
              Banner: isBanner  // Velika slova za C# konvencije
            });
          } catch (error) {
            console.error('Error converting image to base64:', error);
            throw new Error(`Greška pri obradi slike ${form.slike[i].name}`);
          }
        }
      }
      
      // Priprema podataka za backend
      const eventData = {
        naziv: form.naziv,
        opis: form.opis,
        kategorija: form.kategorija,
        slike: base64Images, // Sada šaljemo objekte sa base64 i banner poljima
        datumOd: convertedDatumOd,
        datumDo: convertedDatumDo,
        vremePocetka: form.vremePocetka,
        lokacije: [
          {
            grad: form.grad || '', // Koristi direktno izabrani grad
            mapa: form.adresa || '', // URL ili adresa
            markeri: form.marker ? [
              {
                lat: form.marker.lat,
                lon: form.marker.lon,
                naziv: form.naziv || 'Glavna lokacija',
                boja: '#ff0000', // Crvena boja za glavni marker
                velicina: String(20) // UVEK string!
              }
            ] : []
          }
        ],
        tipoviUlaznica: noTickets ? [] : form.tipoviUlaznica.map(ticket => ({
          tip: ticket.tip,
          bundleKarta: ticket.bundleKarta ? {
            cena: ticket.bundleKarta.cena,
            kolicina: ticket.bundleKarta.kolicina,
            brKupljenihKarata: ticket.bundleKarta.brKupljenihKarata || 0
          } : null,
          dnevneKarte: ticket.dnevneKarte?.map(dk => ({
            dan: dk.dan,
            datum: dk.datum,
            cena: dk.cena,
            kolicina: dk.kolicina,
            brKupljenihKarata: dk.brKupljenihKarata || 0
          })) || []
        })),
        dobavljaciKategorije: form.dobavljaciKategorije || [],
        dani: dani,
        objavljeno: false // Svaki događaj je nacrt
      };

      const result = await eventService.createEvent(eventData);
      
      // Prikaži uspešnu poruku
    setOpenSuccessModal(true);

      // Resetuj formu
      setActiveStep(0);
      setForm(initialForm);
      setNoTickets(false);
      setIsCreatingEvent(false); // Resetuj flag
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      localStorage.removeItem('eventura_no_tickets');
            
    } catch (error) {
      console.error('Error creating event:', error);
      setSubmitError(error.message || 'Greška pri kreiranju događaja');
    } finally {
      setIsSubmitting(false);
      setIsCreatingEvent(false); // Resetuj flag
    }
  };

  return (
    <Box sx={{ maxWidth: 700, margin: '40px auto', p: 2 }}>
      <Paper elevation={3} sx={{ p: 3, position: 'relative' }}>
        <IconButton
          onClick={handleExitCheck}
          sx={{ position: 'absolute', top: 16, left: 16 }}
          aria-label={t('create_event.form.back_btn')}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" align="center" gutterBottom>
          {t('create_event.form.create_event_txt')}
        </Typography>
        <Stepper
          activeStep={activeStep}
          alternativeLabel
          connector={<ColorConnector />}
          sx={{ mb: 4 }}
        >
          {steps.filter((label, idx) => {
            // Sakrij korak 2 (ulaznice) ako je checkbox označen
            if (noTickets && idx === 2) return false;
            return true;
          }).map((label, idx) => (
            <Step key={label}>
              <StepLabel StepIconComponent={StepIconComponent}>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Box>
          {activeStep === 0 && (
            <EventBasicInfo form={form} onChange={handleChange} onImagesChange={handleImagesChange} errors={errors} />
          )}
          {activeStep === 1 && (
            <EventDetails 
              form={form} 
              onChange={handleChange} 
              errors={errors} 
              noTickets={noTickets}
              onNoTicketsChange={setNoTickets}
            />
          )}
          {activeStep === 2 && (
            <EventTickets 
              tickets={form.tipoviUlaznica} 
              onChange={handleTicketsChange} 
              errors={errors}
              eventDates={form.datumOd && form.datumDo ? generateDays(form.datumOd, form.datumDo, form.vremePocetka).map(d => d.datum) : []}
            />
          )}
          {activeStep === 3 && (
            <EventReview form={form} onBack={handleBack} onSubmit={handleSubmit} noTickets={noTickets} />
          )}
        </Box>
        <Box sx={{ display: activeStep === steps.length - 1 ? 'none' : 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button disabled={activeStep === 0} onClick={handleBack} variant="outlined">
            {t('create_event.form.back_btn')}
          </Button>
          {activeStep < (noTickets ? steps.length - 2 : steps.length - 1) && (
            <Button onClick={handleNext} variant="contained" color="primary">
              {t('create_event.form.next_btn')}
            </Button>
          )}
                 </Box>
       </Paper>

      {/* Custom Exit Dialog */}
      <ModernExitDialog
        open={showExitDialog}
        onClose={handleCancelExit}
        onConfirm={handleConfirmExit}
      />

    <Dialog
      open={openSuccessModal}
      onClose={() => setOpenSuccessModal(false)}
      aria-labelledby="success-dialog-title"
      aria-describedby="success-dialog-description"
    >
    <DialogTitle id="success-dialog-title">
      {t('create_event.form.success_title') || 'Uspešno kreiran događaj'}
    </DialogTitle>
    <DialogContent>
    </DialogContent>
    <DialogActions>
      <Button 
        onClick={() => {
          setOpenSuccessModal(false);

          // Reset forme i navigacija
          setActiveStep(0);
          setForm(initialForm);
          setNoTickets(false);
          localStorage.removeItem(LOCAL_STORAGE_KEY);
          localStorage.removeItem('eventura_no_tickets');
          navigate(-1);
        }} 
        autoFocus
      >
        {t('create_event.form.ok_btn') || 'OK'}
      </Button>
    </DialogActions>
  </Dialog>

    </Box>
  );
}
