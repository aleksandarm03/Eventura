import { useState, useEffect, useTransition, useMemo } from "react";
import { FaUserCircle, FaPlus, FaEdit, FaFilter, FaCalendarAlt, FaMapMarkerAlt, FaChevronDown, FaChevronUp } from "react-icons/fa";
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { srLatn } from 'date-fns/locale';
import { organizerService } from '../services/organizerService';
import { authService } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from "react-i18next"
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import maleAvatar from '../assets/manAvatar.jpg';
import womanAvatar from '../assets/womanAvatar.jpg';
import profileAvatar from '../assets/profile-avatar.webp';
import LocationLoader from './LocationLoader';

import styles from "./styles/OrganizerDashboardContent.module.css";

export default function OrganizerDashboardContent() {
    const [user, setUser] = useState(null);
    const [events, setEvents] = useState([]);
    const [filteredEvents, setFilteredEvents] = useState([]);
    const [stats, setStats] = useState({ 
        totalEvents: 0, 
        totalAttendees: 0, 
        totalPrihod: 0
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const { t } = useTranslation()
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [avatarSrc, setAvatarSrc] = useState(null);
    
    // Filter state varijable
    const [filters, setFilters] = useState({
        status: 'all',
        dateFrom: '',
        dateTo: '',
        city: ''
    });
    
    // State za expandable filtere
    const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);
    

    
    // Funkcija za određivanje avatar-a
    const determineAvatar = (userData) => {
        if (!userData) {
            setAvatarSrc(profileAvatar);
            return;
        }
        
        if (userData.slika) {
            // Ako postoji slika u bazi, koristi je
            let imageSrc = userData.slika;
            if (imageSrc && !imageSrc.startsWith('data:image') && !imageSrc.startsWith('http')) {
                imageSrc = `data:image/jpeg;base64,${imageSrc}`;
            }
            setAvatarSrc(imageSrc);
            return;
        }
        
        // Ako nema slike, proveri pol
        const avatarMap = {
            'Muško': maleAvatar,
            'Žensko': womanAvatar,
            'Nepoznato': profileAvatar
        };
        
        setAvatarSrc(avatarMap[userData.pol] || profileAvatar);
    };
    
    // Helper function to format date from YYYY-MM-DD to DD.MM.YYYY
    const formatDate = useMemo(() => {
        return (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return '';
            
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            return `${day}.${month}.${year}`;
        };
    }, []);

    // Helper funkcije za MUI DatePicker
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

    const formatDateForInput = (date) => {
        if (!date) return '';
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    // Helper function to calculate attendees for an event
    const calculateEventAttendees = (event) => {
        if (!event?.tipoviUlaznica || !Array.isArray(event.tipoviUlaznica)) return 0;
        
        let total = 0;
        
        for (let i = 0; i < event.tipoviUlaznica.length; i++) {
            const tip = event.tipoviUlaznica[i];
            if (!tip) continue;
            
            // BUNDLE karta
            if (tip.bundleKarta?.brKupljenihKarata) {
                total += tip.bundleKarta.brKupljenihKarata;
            }
            
            // Dnevne karte
            if (Array.isArray(tip.dnevneKarte)) {
                for (let j = 0; j < tip.dnevneKarte.length; j++) {
                    const dk = tip.dnevneKarte[j];
                    if (dk && typeof dk.brKupljenihKarata === 'number') {
                        total += dk.brKupljenihKarata;
                    }
                }
            }
        }
        
        return total;
    };
    
    // Helper function to determine event status based on objavljeno field and dates
    function getEventStatus(event) {
        if (!event?.objavljeno) {
            return { label: t('organizer_dashboard.events.status.draft'), className: 'status-draft' };
        }
        
        if (!Array.isArray(event.dani) || event.dani.length === 0) {
            return { label: t('organizer_dashboard.events.status.draft'), className: 'status-draft' };
        }
        
        const validDates = event.dani
            .filter(d => d?.datum && !isNaN(new Date(d.datum).getTime()))
            .map(d => new Date(d.datum));
        
        if (validDates.length === 0) {
            return { label: t('organizer_dashboard.events.status.draft'), className: 'status-draft' };
        }
        
        const now = new Date();
        const minDate = new Date(Math.min(...validDates));
        const maxDate = new Date(Math.max(...validDates));
        
        // Uklonimo vreme iz datuma za poređenje
        minDate.setHours(0, 0, 0, 0);
        maxDate.setHours(23, 59, 59, 999);
        now.setHours(12, 0, 0, 0);
        
        if (now < minDate) return { label: t('organizer_dashboard.events.status.upcoming'), className: 'status-upcoming' };
        if (now > maxDate) return { label: t('organizer_dashboard.events.status.finished'), className: 'status-finished' };
        return { label: t('organizer_dashboard.events.status.active'), className: 'status-active' };
    }

    // Helper function to categorize events
    function categorizeEvents(events) {
        if (!Array.isArray(events)) return { drafts: [], upcoming: [], active: [], finished: [] };
        
        const categories = { drafts: [], upcoming: [], active: [], finished: [] };
        
        for (let i = 0; i < events.length; i++) {
            const event = events[i];
            if (!event) continue;
            
            const status = getEventStatus(event);
            if (status?.className) {
                const base = status.className.replace('status-', '');
                const key = base === 'draft' ? 'drafts' : base;
                if (!categories[key]) categories[key] = [];
                categories[key].push(event);
            }
        }
        
        return categories;
    }

    // Funkcija za filtriranje događaja
    const filterEvents = useMemo(() => {
        return (eventsToFilter, currentFilters) => {
            if (!Array.isArray(eventsToFilter)) return [];
            
            return eventsToFilter.filter(event => {
                if (!event) return false;
                
                // Filter po statusu
                if (currentFilters.status !== 'all') {
                    const eventStatus = getEventStatus(event);
                    const statusMap = {
                        'draft': 'status-draft',
                        'upcoming': 'status-upcoming',
                        'active': 'status-active',
                        'finished': 'status-finished'
                    };
                    
                    if (eventStatus.className !== statusMap[currentFilters.status]) {
                        return false;
                    }
                }
                
                // Filter po datumu
                if (currentFilters.dateFrom || currentFilters.dateTo) {
                    const eventDates = event.dani
                        ?.filter(d => d?.datum && !isNaN(new Date(d.datum).getTime()))
                        ?.map(d => new Date(d.datum));
                    
                    if (!eventDates || eventDates.length === 0) return false;
                    
                    const minEventDate = new Date(Math.min(...eventDates));
                    const maxEventDate = new Date(Math.max(...eventDates));
                    
                    if (currentFilters.dateFrom) {
                        const filterFromDate = new Date(currentFilters.dateFrom);
                        if (maxEventDate < filterFromDate) return false;
                    }
                    
                    if (currentFilters.dateTo) {
                        const filterToDate = new Date(currentFilters.dateTo);
                        if (minEventDate > filterToDate) return false;
                    }
                }
                
                // Filter po gradu
                if (currentFilters.city && currentFilters.city.trim() !== '') {
                    const eventCities = event.lokacije
                        ?.map(loc => loc?.grad?.toLowerCase())
                        ?.filter(city => city);
                    
                    if (!eventCities || eventCities.length === 0) return false;
                    
                    const searchCity = currentFilters.city.toLowerCase().trim();
                    const hasMatchingCity = eventCities.some(city => 
                        city.includes(searchCity) || searchCity.includes(city)
                    );
                    
                    if (!hasMatchingCity) return false;
                }
                
                return true;
            });
        };
    }, []);

    // Funkcija za resetovanje filtera
    const resetFilters = () => {
        setFilters({
            status: 'all',
            dateFrom: '',
            dateTo: '',
            city: ''
        });
    };

    // Funkcija za ažuriranje filtera
    const updateFilter = (filterType, value) => {
        setFilters(prev => {
            const newFilters = { ...prev, [filterType]: value };
            
            // Validacija datuma - "od" datum ne može biti veći od "do" datuma
            if (filterType === 'dateFrom' && newFilters.dateTo && value > newFilters.dateTo) {
                newFilters.dateTo = '';
            }
            if (filterType === 'dateTo' && newFilters.dateFrom && value < newFilters.dateFrom) {
                newFilters.dateFrom = '';
            }
            
            return newFilters;
        });
    };

    // Helper function to render event card
    const renderEventCard = (event, index) => {
        if (!event) return null;
        
        const status = getEventStatus(event);
        if (!status?.className || !status?.label) return null;
        
        return (
            <div key={index} className={styles['event-card']}>
                <div className={styles['event-header']}>
                    <h3>{event.naziv || 'Bez naziva'}</h3>
                    <div className={styles['event-header-actions']}>
                        <span className={`${styles['status-badge']} ${styles[status.className]}`}>
                            {status.label}
                        </span>
                        <button 
                            className={styles['edit-event-button']}
                            onClick={() => navigate(`/organizer-dashboard/edit-event/${event.id}?from=dashboard`)}
                        >
                            <FaEdit style={{ marginRight: 6 }} />
                            {t('organizer_dashboard.events.edit_button')}
                        </button>
                    </div>
                </div>
                <div className={styles['event-details']}>
                    <span>
                        {event.dani?.[0]?.datum ? formatDate(event.dani[0].datum) : ''}
                    </span>
                    <span>
                        {event.lokacije?.[0]?.grad || ''}
                    </span>
                    <span>
                        {calculateEventAttendees(event)} {t('organizer_dashboard.events.attendees_label')}
                    </span>
                </div>
            </div>
        );
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError("");

                // Uzimanje ID-a iz tokena
                const token = authService.getToken();
                if (!token) throw new Error(t('organizer_dashboard.login_error'));

                const decoded = authService.decodeToken(token);
                const userId = decoded?.id;
                if (!userId) throw new Error(t('organizer_dashboard.userId_error'));

                // Dohvati korisnika i događaje paralelno
                const [userData, userEvents] = await Promise.all([
                    organizerService.getUserById(userId),
                    organizerService.getEventsByOrganizerUser(userId)
                ]);
                
                // Postavi korisnika
                if (userData) {
                    setUser(userData);
                    determineAvatar(userData);
                }
                
                // Postavi događaje
                const eventsArray = Array.isArray(userEvents) ? userEvents : [];
                setEvents(eventsArray);
                
                // Izračunaj statistiku
                let totalAttendees = 0;
                for (let i = 0; i < eventsArray.length; i++) {
                    const ev = eventsArray[i];
                    if (ev) {
                        totalAttendees += calculateEventAttendees(ev);
                    }
                }
                
                // Dohvati prihod organizatora
                let totalPrihod = 0;
                try {
                    const revenueData = await organizerService.getOrganizerRevenue(userId);
                    totalPrihod = revenueData?.totalRevenue || 0;
                } catch (revenueError) {
                    console.warn('Greška pri dohvatanju prihoda:', revenueError);
                }
                
                setStats({
                    totalEvents: eventsArray.length,
                    totalAttendees,
                    totalPrihod
                });
                
            } catch (err) {
                console.error('Error in fetchData:', err);
                setError(err.message || t('organizer_dashboard.loading_data_error'));
                setEvents([]);
                setStats({ totalEvents: 0, totalAttendees: 0, totalPrihod: 0 });
            } finally {
                setLoading(false);
            }
        };
        
        fetchData();
        
        // Prikaži snackbar ako je profil uređen
        if (localStorage.getItem('profileEdited') === '1') {
            setSnackbar({ open: true, message: 'Uspešno ste uredili profil!', severity: 'success' });
            localStorage.removeItem('profileEdited');
        }
    }, []);

    // useEffect za filtriranje događaja
    useEffect(() => {
        if (events.length > 0) {
            const filtered = filterEvents(events, filters);
            setFilteredEvents(filtered);
        } else {
            setFilteredEvents([]);
        }
    }, [events, filters, filterEvents]);

    if (error) return <div className={styles['dashboard-container']}><p style={{color: 'red'}}>{error}</p></div>;

    // Prikaži loading spinner dok se učitavaju podaci
    if (loading) {
        return (
            <div className={styles['dashboard-container']}>
                <div style={{ 
                    position: 'relative', 
                    width: '100%', 
                    height: '50vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <LocationLoader 
                        size="large"
                    />
                </div>
            </div>
        );
    }

    // Proveri da li je events definisan pre nego što se poziva categorizeEvents
    const { drafts, upcoming, active, finished } = categorizeEvents(filteredEvents || []);

    return (
        <div className={styles['dashboard-container']}>
            {snackbar?.open && (
              <Snackbar
                open={snackbar?.open || false}
                autoHideDuration={2000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
              >
                <Alert
                  onClose={() => setSnackbar({ ...snackbar, open: false })}
                  severity={snackbar?.severity || 'success'}
                  className="snackbar-alert"
                  sx={{ width: '100%' }}
                >
                  {snackbar?.message || ''}
                </Alert>
              </Snackbar>
            )}
            <div className={`${styles['profile-card']} ${styles['left-align']}`}>
                <div className={styles['profile-info']}>
                    {avatarSrc ? (
                        <img 
                            src={avatarSrc} 
                            alt="Profilna slika" 
                            className={styles['profile-icon']}
                            style={{ borderRadius: '50%', width: '60px', height: '60px', objectFit: 'cover' }}
                        />
                    ) : (
                        <FaUserCircle className={styles['profile-icon']} />
                    )}
                    <div className={styles['profile-text']}>
                        {user?.organizacija && user.organizacija.naziv && user.organizacija.naziv !== '/' && user.organizacija.naziv.trim() !== '' ? (
                            <>
                                <h2 className={styles['profile-name']}>{user.organizacija.naziv}</h2>
                                <p className={styles['profile-role']}>
                                    {user.organizacija.pib ? `PIB: ${user.organizacija.pib}` : (user.organizacija.opis || t('organizer_dashboard.profile.role'))}
                                </p>
                            </>
                        ) : (
                            <>
                                <h2 className={styles['profile-name']}>{user?.ime || 'Nepoznato'} {user?.prezime || 'Nepoznato'}</h2>
                                <p className={styles['profile-role']}>Email: {user?.email || 'Nepoznato'}</p>
                            </>
                        )}
                    </div>
                </div>
                <button className={styles['edit-button']} onClick={() => navigate('/organizer-dashboard/profile-organizer')}>{t('organizer_dashboard.profile.edit_button')}</button>
            </div>

            <div className={`${styles['stats-container']} ${styles['left-align']}`}>
                <div className={styles['stat-card']}>
                    <h3>{t('organizer_dashboard.stats.total_events')}</h3>
                    <p className={styles['stat-value']}>{stats?.totalEvents || 0}</p>
                    {/* <p className="stat-change">+2 od prošlog meseca</p> */}
                </div>
                <div className={styles['stat-card']}>
                    <h3>{t('organizer_dashboard.stats.total_attendees')}</h3>
                    <p className={styles['stat-value']}>{stats?.totalAttendees || 0}</p>
                    {/* <p className="stat-change">+15% od prošlog meseca</p> */}
                </div>
                <div className={styles['stat-card']}>
                    <h3>{t('organizer_dashboard.stats.total_revenue')}</h3>
                    <p className={styles['stat-value']}>
                        {typeof stats?.totalPrihod === 'number' ? stats.totalPrihod.toLocaleString('sr-RS') : '0'} din
                    </p>
                    {/* <p className="stat-change">+8% od prošlog meseca</p> */}
                </div>
            </div>

            {/* Filteri za događaje */}
            <div className={`${styles['filters-container']} ${styles['left-align']}`}>
                <div className={styles['filters-header']} onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}>
                    <h3 className={styles['filters-title']}>
                        <FaFilter style={{ marginRight: 8 }} />
                        {t('organizer_dashboard.filters.filter')}
                    </h3>
                    <div className={styles['filters-header-actions']}>
                        <button 
                            className={styles['reset-filters-button']}
                            onClick={(e) => {
                                e.stopPropagation();
                                resetFilters();
                            }}
                        >
                            {t('organizer_dashboard.filters.reset')}
                        </button>
                        {isFiltersExpanded ? (
                            <FaChevronUp className={styles['expand-icon']} />
                        ) : (
                            <FaChevronDown className={styles['expand-icon']} />
                        )}
                    </div>
                </div>
                
                <div className={`${styles['filters-content']} ${isFiltersExpanded ? styles['expanded'] : ''}`}>
                    {/* Filter po statusu */}
                    <div className={styles['filter-group']}>
                        <label className={styles['filter-label']}>
                            {t('organizer_dashboard.filters.event-status.status')}
                        </label>
                        <select
                            className={styles['filter-select']}
                            value={filters.status}
                            onChange={(e) => updateFilter('status', e.target.value)}
                        >
                            <option value="all">{t('organizer_dashboard.filters.event-status.all')}</option>
                            <option value="draft">{t('organizer_dashboard.filters.event-status.draft')}</option>
                            <option value="upcoming">{t('organizer_dashboard.filters.event-status.upcoming')}</option>
                            <option value="active">{t('organizer_dashboard.filters.event-status.active')}</option>
                            <option value="finished">{t('organizer_dashboard.filters.event-status.finished')}</option>
                        </select>
                    </div>

                    {/* Filter po datumu */}
                    <div className={styles['filter-group']}>
                        <label className={styles['filter-label']}>
                            <FaCalendarAlt style={{ marginRight: 6 }} />
                            {t('organizer_dashboard.filters.start-date')}
                        </label>
                        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                            <DatePicker
                                value={parseDate(filters.dateFrom)}
                                onChange={date => updateFilter('dateFrom', formatDateForInput(date))}
                                format="dd.MM.yyyy"
                                slotProps={{ 
                                    textField: { 
                                        className: styles['filter-input'],
                                        placeholder: 'dd.mm.yyyy'
                                    }
                                }}
                            />
                        </LocalizationProvider>
                    </div>

                    <div className={styles['filter-group']}>
                        <label className={styles['filter-label']}>
                            <FaCalendarAlt style={{ marginRight: 6 }} />
                            {t('organizer_dashboard.filters.end-date')}
                        </label>
                        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={srLatn}>
                            <DatePicker
                                value={parseDate(filters.dateTo)}
                                onChange={date => updateFilter('dateTo', formatDateForInput(date))}
                                format="dd.MM.yyyy"
                                slotProps={{ 
                                    textField: { 
                                        className: styles['filter-input'],
                                        placeholder: 'dd.mm.yyyy'
                                    }
                                }}
                            />
                        </LocalizationProvider>
                    </div>
                    
                    {/* Poruka o grešci za datume */}
                    {filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo && (
                        <div className={styles['date-error-message']}>
                            {t('organizer_dashboard.filters.date-error')}
                        </div>
                    )}

                    {/* Filter po gradu */}
                    <div className={styles['filter-group']}>
                        <label className={styles['filter-label']}>
                            <FaMapMarkerAlt style={{ marginRight: 6 }} />
                            {t('organizer_dashboard.filters.city')}
                        </label>
                        <input
                            type="text"
                            className={styles['filter-input']}
                            placeholder={t('organizer_dashboard.filters.input-city')}
                            value={filters.city}
                            onChange={(e) => updateFilter('city', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className={`${styles['content-section']} ${styles['left-align']}`}>
                <div className={styles['events-header']}>
                    <h2>{t('organizer_dashboard.events.title')}</h2>
                    <button className={styles['add-event-button']} onClick={() => navigate('/organizer-dashboard/create-event-form')}>
                        <FaPlus style={{ marginRight: 8 }} />{t('organizer_dashboard.events.add_button')}
                    </button>
                </div>

                {/* Uslovno prikazivanje sekcija - prikaži samo ako ima događaja */}
                
                {/* Nacrti sekcija - prikaži samo ako ima događaja */}
                {drafts.length > 0 && (
                    <div className={styles['events-section']}>
                        <h3 className={styles['section-title']}>{t('organizer_dashboard.events.drafts')} ({drafts.length})</h3>
                        <div className={styles['event-cards-wrapper']}>
                            {drafts.map((event, index) => renderEventCard(event, index))}
                        </div>
                    </div>
                )}

                {/* Predstojeći događaji sekcija - prikaži samo ako ima događaja */}
                {upcoming.length > 0 && (
                    <div className={styles['events-section']}>
                        <h3 className={styles['section-title']}>{t('organizer_dashboard.events.upcoming')} ({upcoming.length})</h3>
                        <div className={styles['event-cards-wrapper']}>
                            {upcoming.map((event, index) => renderEventCard(event, index))}
                        </div>
                    </div>
                )}

                {/* Aktivni događaji sekcija - prikaži samo ako ima događaja */}
                {active.length > 0 && (
                    <div className={styles['events-section']}>
                        <h3 className={styles['section-title']}>{t('organizer_dashboard.events.active')} ({active.length})</h3>
                        <div className={styles['event-cards-wrapper']}>
                            {active.map((event, index) => renderEventCard(event, index))}
                        </div>
                    </div>
                )}

                {/* Završeni događaji sekcija - prikaži samo ako ima događaja */}
                {finished.length > 0 && (
                    <div className={styles['events-section']}>
                        <h3 className={styles['section-title']}>{t('organizer_dashboard.events.finished')} ({finished.length})</h3>
                        <div className={styles['event-cards-wrapper']}>
                            {finished.map((event, index) => renderEventCard(event, index))}
                        </div>
                    </div>
                )}

                {/* Poruka kada nema događaja u bilo kojoj kategoriji */}
                {drafts.length === 0 && upcoming.length === 0 && active.length === 0 && finished.length === 0 && (
                    <div className={styles['events-section']}>
                        <div className={styles['no-events-container']}>
                            <p className={styles['no-events-message']}>
                                {filters.status !== 'all' || filters.dateFrom || filters.dateTo || filters.city ? 
                                    t('organizer_dashboard.filters.no-events-with-filters') :
                                    t('organizer_dashboard.events.no_events_message')
                                }
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}