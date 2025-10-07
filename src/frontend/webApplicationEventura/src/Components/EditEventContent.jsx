import React, { useState, useEffect, lazy, Suspense } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Grid, 
  Chip, 
  Tabs, 
  Tab,
  IconButton,
  Avatar,
  Divider,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Tooltip,
  Button,
  LinearProgress
} from '@mui/material';
import { FaArrowLeft as ArrowBackIcon, FaCalendarAlt as CalendarIcon, FaClock as TimeIcon, FaMapMarkerAlt as LocationIcon, FaTicketAlt as TicketIcon, FaBuilding as BusinessIcon, FaChartBar as AnalyticsIcon, FaTag as PromoIcon, FaBullhorn as AnnouncementIcon, FaEdit as EditIcon, FaEye as VisibilityIcon, FaEyeSlash as VisibilityOffIcon, FaUsers as PeopleIcon } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { eventService } from '../services/eventService';
import { useTranslation } from "react-i18next"
import styles from './styles/EditEventContent.module.css';

import config from '../config.js';

// Lazy-load tab components to reduce initial bundle size
const loadOverviewTab = () => import('./EditEvent/tabs/OverviewTab');
const loadBasicInfoTab = () => import('./EditEvent/tabs/BasicInfoTab');
const loadSuppliersTab = () => import('./EditEvent/tabs/SuppliersTab');
const loadTicketsPromoTab = () => import('./EditEvent/tabs/TicketsPromoTab');
const loadNotificationTab = () => import('./EditEvent/tabs/NotificationTab');
const loadAnalyticsTab = () => import('./EditEvent/tabs/AnalyticsTab');

const OverviewTab = lazy(loadOverviewTab);
const BasicInfoTab = lazy(loadBasicInfoTab);
const SuppliersTab = lazy(loadSuppliersTab);
const TicketsPromoTab = lazy(loadTicketsPromoTab);
const NotificationTab = lazy(loadNotificationTab);
const AnalyticsTab = lazy(loadAnalyticsTab);

// Funkcija za formatiranje datuma u dd.mm.yyyy format
const formatDisplayDate = (dateStr) => {
  if (!dateStr) return 'Nije uneto';
  
  try {
    // Parsiraj datum (podržava ISO format, yyyy-mm-dd, i druge formate)
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return 'Nije uneto';
    }
    
    // Formatiraj u dd.mm.yyyy format
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  } catch (error) {
    console.error('Greška pri formatiranju datuma:', error);
    return 'Nije uneto';
  }
};



function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`event-tabpanel-${index}`}
      aria-labelledby={`event-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default function EditEventContent({ eventId }) {
  const [activeTab, setActiveTab] = useState(0);
  const [eventData, setEventData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersLoading, setSuppliersLoading] = useState(true);
  const [suppliersError, setSuppliersError] = useState(null);
  const [publishingLoading, setPublishingLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation()

  // Funkcija za generisanje ključa za localStorage
  const getTabStorageKey = () => `editEventTab_${eventId}`;

  // Funkcija za proveru da li je korisnik došao sa dashboard-a
  const isFromDashboard = () => {
    const url = new URL(window.location);
    const fromParam = url.searchParams.get('from');
    return fromParam === 'dashboard';
  };

  // Inicijalizacija aktivnog taba
  useEffect(() => {
    const savedTab = localStorage.getItem(getTabStorageKey());
    const fromDashboard = isFromDashboard();
    
    if (fromDashboard) {
      // Ako je došao sa dashboard-a, uvek otvori OverviewTab
      setActiveTab(0);
      localStorage.removeItem(getTabStorageKey()); // Očisti sačuvani tab
      
      // Ukloni URL parametar da ne ostane u URL-u
      const url = new URL(window.location);
      url.searchParams.delete('from');
      window.history.replaceState({}, '', url);
    } else if (savedTab !== null) {
      // Ako je već bio na stranici, vrati na sačuvani tab
      const tabIndex = parseInt(savedTab);
      if (tabIndex >= 0 && tabIndex <= 5) { // 0-5 su validni indeksi tabova
        setActiveTab(tabIndex);
      }
    }
  }, [eventId]);

  // Dodaj useEffect za refresh supplier podataka kada se prebacuje na SuppliersTab
  useEffect(() => {
    if (activeTab === 2 && eventData?.id) {
      // Refresh supplier podataka kada se aktivira SuppliersTab
      const refreshSuppliers = async () => {
        setSuppliersLoading(true);
        setSuppliersError(null);
        
        try {
          // Dohvati ažurirane podatke o event-u
          const updatedEventResponse = await fetch(`${config.API_BASE_URL}/Event/${eventData.id}`);
          if (updatedEventResponse.ok) {
            const updatedEventData = await updatedEventResponse.json();
            
            // Ažuriraj eventData
            setEventData(updatedEventData);
            
            // Dohvati ažurirane podatke o dobavljačima
            const idsSet = new Set();
            
            if (Array.isArray(updatedEventData.resursi)) {
              updatedEventData.resursi.forEach(resurs => {
                if (resurs.vlasnikId || resurs.VlasnikId) {
                  idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
                }
              });
            }
            
            if (Array.isArray(updatedEventData.Resursi)) {
              updatedEventData.Resursi.forEach(resurs => {
                if (resurs.vlasnikId || resurs.VlasnikId) {
                  idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
                }
              });
            }
            
            const ids = Array.from(idsSet);
            if (ids.length > 0) {
              const results = await Promise.all(
                ids.map(async (supplierId) => {
                  try {
                    const res = await fetch(`${config.API_BASE_URL}/User/${supplierId}`);
                    if (!res.ok) return null;
                    return await res.json();
                  } catch (e) {
                    return null;
                  }
                })
              );
              const validSuppliers = results.filter(Boolean);
              setSuppliers(validSuppliers);
            } else {
              setSuppliers([]);
            }
          }
        } catch (error) {
          console.error('Greška pri osvežavanju podataka o dobavljačima:', error);
          setSuppliersError('Greška pri učitavanju dobavljača');
        } finally {
          setSuppliersLoading(false);
        }
      };
      
      refreshSuppliers();
    }
  }, [activeTab, eventData?.id]);

  // Funkcija za dohvatanje podataka o događaju iz baze
  const fetchEventData = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!eventId) {
        throw new Error('ID događaja nije prosleđen');
      }
      const data = await eventService.getEventById(eventId);
      setEventData(data);
    } catch (err) {
      console.error('Greška pri učitavanju događaja:', err);
      setError(err.message || 'Greška pri učitavanju podataka o događaju');
    } finally {
      setLoading(false);
    }
  };

  // Dohvati podatke o događaju iz baze
  useEffect(() => {
    fetchEventData();
  }, [eventId]);

  // Dohvati dobavljače kad se eventData promeni
  useEffect(() => {
    const fetchSuppliers = async () => {
      if (!eventData) return;
      setSuppliersLoading(true);
      setSuppliersError(null);
      try {
        const API_BASE_URL = config.API_BASE_URL;
        const idsSet = new Set();
        
        // Dohvati dobavljače iz polja Resursi
        if (Array.isArray(eventData.resursi)) {
          eventData.resursi.forEach(resurs => {
            if (resurs.vlasnikId || resurs.VlasnikId) {
              idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
            }
          });
        }
        
        // Takođe proveri i polje Resursi (za slučaj da je različito imenovanje)
        if (Array.isArray(eventData.Resursi)) {
          eventData.Resursi.forEach(resurs => {
            if (resurs.vlasnikId || resurs.VlasnikId) {
              idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
            }
          });
        }
        
        const ids = Array.from(idsSet);
        if (ids.length === 0) {
          setSuppliers([]);
          setSuppliersLoading(false);
          return;
        }
        const results = await Promise.all(
          ids.map(async (supplierId) => {
            try {
              const res = await fetch(`${API_BASE_URL}/User/${supplierId}`);
              if (!res.ok) {
                // Ako korisnik ne postoji, vrati null umesto da baci grešku
                return null;
              }
              const user = await res.json();
              return user;
            } catch (e) {
              return null;
            }
          })
        );
        // Filtriraj null vrednosti (korisnici koji ne postoje)
        const validSuppliers = results.filter(Boolean);
        setSuppliers(validSuppliers);
      } catch (e) {
        setSuppliersError('Greška pri dohvatanju dobavljača.');
      } finally {
        setSuppliersLoading(false);
      }
    };
    fetchSuppliers();
  }, [eventData]);

  // Callback funkcija za ažuriranje eventData nakon uspešnog čuvanja
  const handleEventUpdate = async (updatedEventData) => {
    try {
      // Koristi PATCH za delimično ažuriranje
      await eventService.patchEvent(eventId, updatedEventData);
      
      // Ažuriraj lokalno stanje sa novim podacima
      setEventData(prevData => ({
        ...prevData,
        ...updatedEventData
      }));
    } catch (error) {
      console.error('Greška pri ažuriranju događaja:', error);
      throw error; // Prosledi grešku nazad komponenti
    }
  };

  // Funkcija za ažuriranje eventData iz SuppliersTab komponente
  const updateEventData = (newEventData) => {
    setEventData(newEventData);
  };

  // Dodaj funkciju u globalni scope da bi SuppliersTab mogao da je pozove
  useEffect(() => {
    window.updateEventData = updateEventData;
    return () => {
      delete window.updateEventData;
    };
  }, []);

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

  // Funkcija za ažuriranje objavljenog stanja
  const handlePublishToggle = async () => {
    if (!eventData) return;
    
    setPublishingLoading(true);
    try {
      const newObjavljeno = !eventData.objavljeno;
      
      // Koristi PATCH za delimično ažuriranje
      await eventService.patchEvent(eventId, { objavljeno: newObjavljeno });
      
      // Ažuriraj lokalno stanje
      setEventData(prev => ({
        ...prev,
        objavljeno: newObjavljeno
      }));
      
  
    } catch (error) {
      console.error('Greška pri objavljivanju/sakrivanju događaja:', error);
    } finally {
      setPublishingLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    localStorage.setItem(getTabStorageKey(), newValue.toString());

    // Preload next likely tab to improve responsiveness
    switch (newValue) {
      case 0: loadBasicInfoTab(); break;
      case 1: loadSuppliersTab(); break;
      case 2: loadTicketsPromoTab(); break;
      case 3: loadNotificationTab(); break;
      case 4: loadAnalyticsTab(); break;
      default: break;
    }
  };

  // Funkcija za izračunavanje ukupnog broja kreiranih karata
  const getTotalCapacity = () => {
    if (!eventData.tipoviUlaznica) return 0;
    let totalCapacity = 0;
    
    eventData.tipoviUlaznica.forEach(tip => {
      // BUNDLE karte
      if (tip.bundleKarta) {
        totalCapacity += tip.bundleKarta.kolicina || 0;
      }
      
      // Dnevne karte
      if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        tip.dnevneKarte.forEach(dk => {
          totalCapacity += dk.kolicina || 0;
        });
      }
    });
    
    return totalCapacity;
  };

  // Funkcija za izračunavanje ukupnog broja prodanih karata
  const getTotalSold = () => {
    if (!eventData.tipoviUlaznica) return 0;
    let totalSold = 0;
    
    eventData.tipoviUlaznica.forEach(tip => {
      // BUNDLE karte
      if (tip.bundleKarta) {
        totalSold += tip.bundleKarta.brKupljenihKarata || 0;
      }
      
      // Dnevne karte
      if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        tip.dnevneKarte.forEach(dk => {
          totalSold += dk.brKupljenihKarata || 0;
        });
      }
    });
    
    return totalSold;
  };

  // Funkcija za izračunavanje procenta prodaje
  const calculateProgress = () => {
    const totalSold = getTotalSold();
    const totalCapacity = getTotalCapacity();
    
    return totalCapacity > 0 ? (totalSold / totalCapacity) * 100 : 0;
  };

  // Funkcija za proveru da li je događaj besplatan (nema ulaznica)
  const isFreeEvent = () => {
    return !eventData.tipoviUlaznica || eventData.tipoviUlaznica.length === 0;
  };

  // Funkcija za broj dobavljača iz svih izvora
  // const getUniqueSuppliersCount = () => { ... } // ukloni ovu funkciju

  const getEventStatus = () => {
    // Ako događaj nije objavljen, uvek je nacrt
    if (!eventData || !eventData.objavljeno) {
      return { label: t('edit-event.status.draft'), className: 'status-draft' };
    }
    
    // Ako je objavljen, proveravamo datume
    if (!eventData.dani || !Array.isArray(eventData.dani) || eventData.dani.length === 0) {
      return { label: t('edit-event.status.draft'), className: 'status-draft' };
    }
    
    // Pretpostavljamo da su svi datumi stringovi u formatu 'YYYY-MM-DD'
    const dates = eventData.dani.map(d => new Date(d.datum));
    const minDate = new Date(Math.min(...dates));
    const maxDate = new Date(Math.max(...dates));
    const now = new Date();
    
    // Uklonimo vreme iz datuma za poređenje
    minDate.setHours(0,0,0,0);
    maxDate.setHours(23,59,59,999);
    now.setHours(12,0,0,0); // Sredina dana
    
    if (now < minDate) {
      return { label: t('edit-event.status.incoming'), className: 'status-upcoming' };
    }
    if (now > maxDate) {
      return { label: t('edit-event.status.finished'), className: 'status-finished' };
    }
    return { label: t('edit-event.status.active'), className: 'status-active' };
  };

  // (Uklonjeno) Automatsko prebacivanje tabova kada je događaj besplatan

  // Prikaži loading stanje
  if (loading) {
    return (
      <div className={styles['edit-event-container']}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
          <CircularProgress />
        </div>
      </div>
    );
  }

  // Prikaži grešku
  if (error) {
    return (
      <div className={styles['edit-event-container']}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <IconButton
          onClick={() => navigate('/organizer-dashboard')}
          className={styles['back-button']}
        >
          <ArrowBackIcon />
        </IconButton>
      </div>
    );
  }

  // Ako nema podataka o događaju
  if (!eventData) {
    return (
      <div className={styles['edit-event-container']}>
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('edit-event.not-found')}
        </Alert>
        <IconButton
          onClick={() => navigate('/organizer-dashboard')}
          className={styles['back-button']}
        >
          <ArrowBackIcon />
        </IconButton>
      </div>
    );
  }

  return (
    <div className={styles['edit-event-container']}>
      {/* Header sa nazad dugmetom */}
      <div className={styles['edit-event-header']}>
        <IconButton
          onClick={() => navigate('/organizer-dashboard')}
          className={styles['back-button']}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography 
          variant="h4" 
          component="h1" 
          className={styles['event-title']}
          sx={{ 
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            hyphens: 'auto',
            maxWidth: '100%'
          }}
        >
          {eventData.naziv}
        </Typography>
        <Tooltip title={
          isEventFinished() 
            ? t('edit-event.event-finished-no-publish') 
            : (eventData.objavljeno ? t('edit-event.hide-text') : t('edit-event.publish-text'))
        }>
          <Button
            variant="contained"
            color={eventData.objavljeno ? 'error' : 'success'}
            startIcon={eventData.objavljeno ? <VisibilityOffIcon /> : <VisibilityIcon />}
            onClick={handlePublishToggle}
            disabled={publishingLoading || isEventFinished()}
            className={styles['publish-button']}
            sx={{
              '&:disabled': {
                backgroundColor: '#9ca3af',
                color: '#6b7280',
                cursor: 'not-allowed'
              }
            }}
          >
            {publishingLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              eventData.objavljeno ? t('edit-event.hide') : t('edit-event.publish')
            )}
          </Button>
        </Tooltip>
      </div>

      {/* Osnovne informacije o događaju */}
      <Paper elevation={2} className={styles['event-info-card']}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <div className={styles['info-item']}>
              <CalendarIcon className={styles['info-icon']} />
              <Typography 
                variant="body1"
                sx={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto'
                }}
              >
                {formatDisplayDate(eventData.datumOd)} - {formatDisplayDate(eventData.datumDo)}
              </Typography>
            </div>
            <div className={styles['info-item']}>
              <TimeIcon className={styles['info-icon']} />
              <Typography 
                variant="body1"
                sx={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto'
                }}
              >
                {eventData.vremePocetka || 'Nije uneto'}
              </Typography>
            </div>
            <div className={styles['info-item']}>
              <LocationIcon className={styles['info-icon']} />
              <Typography 
                variant="body1"
                sx={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto'
                }}
              >
                {eventData.lokacije && eventData.lokacije.length > 0 ? eventData.lokacije[0].grad : 'Nije uneto'}
              </Typography>
            </div>
          </Grid>
        </Grid>
      </Paper>

      {/* Statistike - koristimo isti stil kao na dashboard-u */}
      <div className={styles['stats-container']}>
        {isFreeEvent() ? (
          // Za besplatne događaje - spojena kartica
          <div className={styles['stat-card']}>
            <div className={styles['stat-header']}>
              <TicketIcon className={styles['stat-icon']} />
              <Typography variant="h6">{t('edit-event.free-event')}</Typography>
            </div>
            <Typography variant="h6" className={styles['stat-description']}>
              {t('edit-event.no-paying-tickets')}
            </Typography>
          </div>
        ) : (
          // Za događaje sa ulaznicama - odvojene kartice
          <>
            <div className={styles['stat-card']}>
              <div className={styles['stat-header']}>
                <TicketIcon className={styles['stat-icon']} />
                <Typography variant="h6">{t('edit-event.ticket-selling.text')}</Typography>
              </div>
              <Typography variant="h4" className={styles['stat-value']}>
                {getTotalSold()}/{getTotalCapacity()}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={calculateProgress()} 
                className={styles['progress-bar']}
              />
              <Typography variant="body2" className={styles['stat-description']}>
                {calculateProgress().toFixed(1)}% {t('edit-event.ticket-selling.sold')}
              </Typography>
            </div>

            <div className={styles['stat-card']}>
              <div className={styles['stat-header']}>
                <PeopleIcon className={styles['stat-icon']} />
                <Typography variant="h6">{t('edit-event.capacity.capacity')}</Typography>
              </div>
              <Typography variant="h4" className={styles['stat-value']}>
                {getTotalCapacity()}
              </Typography>
              <Typography variant="body2" className={styles['stat-description']}>
                {t('edit-event.capacity.max_attendees')}
              </Typography>
            </div>
          </>
        )}

        <div className={styles['stat-card']}>
          <div className={styles['stat-header']}>
            <BusinessIcon className={styles['stat-icon']} />
            <Typography variant="h6">{t('edit-event.suppliers.suppliers')}</Typography>
          </div>
          <Typography variant="h4" className={styles['stat-value']}>
            {suppliers.length}
          </Typography>
          <Typography variant="body2" className={styles['stat-description']}>
            {t('edit-event.suppliers.active_partners')}
          </Typography>
        </div>

        <div className={styles['stat-card']}>
          <div className={styles['stat-header']}>
            <VisibilityIcon className={styles['stat-icon']} />
            <Typography variant="h6">{t('edit-event.status.active')}</Typography>
          </div>
          <span className={`${styles['status-badge']} ${styles[getEventStatus().className]}`}>
            {getEventStatus().label}
          </span>
        </div>
      </div>

      {/* Prikaz greške za dobavljače */}
      {suppliersError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {suppliersError}
        </Alert>
      )}

      {/* Navbar sa opcijama */}
      <Paper elevation={2} className={styles['navbar-container']}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          className={styles['navbar-tabs']}
          onMouseMove={(e) => {
            const target = e.target;
            if (target && target.getAttribute && target.getAttribute('role') === 'tab') {
              const index = Array.from(target.parentElement?.children || []).indexOf(target);
              switch (index) {
                case 0: loadOverviewTab(); break;
                case 1: loadBasicInfoTab(); break;
                case 2: loadSuppliersTab(); break;
                case 3: loadTicketsPromoTab(); break;
                case 4: loadNotificationTab(); break;
                case 5: loadAnalyticsTab(); break;
                default: break;
              }
            }
          }}
        >
          <Tab label={t('edit-event.navbar.overview')} icon={<VisibilityIcon />} iconPosition="start" />
          <Tab label={t('edit-event.navbar.basic-info')} icon={<EditIcon />} iconPosition="start" />
          <Tab label={t('edit-event.navbar.suppliers')} icon={<BusinessIcon />} iconPosition="start" />
          <Tab label={t('edit-event.navbar.tickets/promo')} icon={<PromoIcon />} iconPosition="start" />
          <Tab label={t('edit-event.navbar.notifications')} icon={<AnnouncementIcon />} iconPosition="start" />
          <Tab label={t('edit-event.navbar.analitics')} icon={<AnalyticsIcon />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Sadržaj tabova */}
      <TabPanel value={activeTab} index={0}>
        {eventData && (
          <Suspense fallback={<CircularProgress />}>
            <OverviewTab eventData={eventData} />
          </Suspense>
        )}
      </TabPanel>

      <TabPanel value={activeTab} index={1}>
        {eventData && (
          <Suspense fallback={<CircularProgress />}>
            <BasicInfoTab eventData={eventData} onUpdate={handleEventUpdate} />
          </Suspense>
        )}
      </TabPanel>

      <TabPanel value={activeTab} index={2}>
        {eventData && (
          <Suspense fallback={<CircularProgress />}>
            <SuppliersTab eventData={eventData} suppliers={suppliers} setSuppliers={setSuppliers} loading={suppliersLoading} error={suppliersError} onEventUpdate={updateEventData} />
          </Suspense>
        )}
      </TabPanel>

      <TabPanel value={activeTab} index={3}>
        {eventData && (
          <div className={isFreeEvent() ? styles['blur-wrapper'] : ''}>
            <TicketsPromoTab eventData={eventData} onEventDataUpdate={updateEventData} />
            {isFreeEvent() && (
              <div className={styles['overlay-blur']}>
                <div className={styles['overlay-content']}>
                  <PromoIcon className={styles['overlay-icon']} />
                  <Typography variant="h5" className={styles['overlay-title']}>
                    {t('edit-event.free-event')}
                  </Typography>
                  <Typography variant="body1" className={styles['overlay-text']}>
                    {t('edit-event.no-paying-tickets')}
                  </Typography>
                  <Typography variant="body2" className={styles['overlay-hint']}>
                    {t('edit-event.disabled-ticket-promo-tab')}
                  </Typography>
                </div>
              </div>
            )}
          </div>
        )}
      </TabPanel>

      <TabPanel value={activeTab} index={4}>
        {eventData && (
          <Suspense fallback={<CircularProgress />}>
            <NotificationTab event={eventData} />
          </Suspense>
        )}
      </TabPanel>

      <TabPanel value={activeTab} index={5}>
        <Suspense fallback={<CircularProgress />}>
          <AnalyticsTab eventData={eventData} />
        </Suspense>
      </TabPanel>
    </div>
  );
} 