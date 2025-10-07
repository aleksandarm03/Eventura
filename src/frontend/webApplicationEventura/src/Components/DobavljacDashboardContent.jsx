import React, { useState, useEffect } from 'react';
import './styles/DobavljacDashboard.css';
import { useTranslation } from 'react-i18next';
import { FaUser, FaCalendarAlt, FaMapMarkerAlt, FaUserTie, FaPlus, FaUserCircle, FaBox, FaCheckCircle, FaRegCalendarCheck, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import UpcomingEventsWithFilters from './UpcomingEventsWithFilters';
import { eventService } from '../services/eventService';
import Modal from 'react-modal';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import maleAvatar from '../assets/manAvatar.jpg';
import womanAvatar from '../assets/womanAvatar.jpg';
import profileAvatar from '../assets/profile-avatar.webp';
import config from '../config.js';
import LocationLoader from './LocationLoader';

// Preuzmi kategorije iz EventBasicInfo.jsx

// Postavi appElement za react-modal (najbolje u root fajlu, ali može i ovde)
if (typeof document !== 'undefined') {
  Modal.setAppElement('#root');
}

export default function DobavljaciDashboard(){
    const { t } = useTranslation();
    
    // Fiksne kategorije na srpskom jeziku za čuvanje u bazi
    const dobavljaciKategorijeSrpski = [
      'Audio oprema',
      'Rasveta',
      'Ketering',
      'Oprema',
      'Foto/video',
      'Zabava',
      'Obezbeđenje',
      'Smeštaj',
      'Drugo'
    ];

    // Kategorije za prikaz korisniku (sa prevodom)
    const dobavljaciKategorijePrikaz = [
      t('supplier_dashboard.categories.audio'),
      t('supplier_dashboard.categories.lighting'),
      t('supplier_dashboard.categories.catering'),
      t('supplier_dashboard.categories.equipment'),
      t('supplier_dashboard.categories.photo_video'),
      t('supplier_dashboard.categories.entertainment'),
      t('supplier_dashboard.categories.security'),
      t('supplier_dashboard.categories.accommodation'),
      t('supplier_dashboard.categories.other')
    ];

    // Mapiranje između prikazanih kategorija i srpskih naziva
    const kategorijaMapiranje = {};
    dobavljaciKategorijePrikaz.forEach((prikaz, index) => {
      kategorijaMapiranje[prikaz] = dobavljaciKategorijeSrpski[index];
    });

    // Obrnut mapiranje - od srpskih naziva ka prikazanim kategorijama
    const obrnutoKategorijaMapiranje = {};
    dobavljaciKategorijeSrpski.forEach((srpski, index) => {
      obrnutoKategorijaMapiranje[srpski] = dobavljaciKategorijePrikaz[index];
    });
    
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('events');
    const [appliedEvents, setAppliedEvents] = useState([]);
    const [loadingApplied, setLoadingApplied] = useState(false);
    const [searchApplied, setSearchApplied] = useState('');
    const [selectedDayByEvent, setSelectedDayByEvent] = useState({});

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [newResurs, setNewResurs] = useState({
      naziv: '',
      opis: '',
      tip: '',
    });
    const [modalError, setModalError] = useState('');
    const [adding, setAdding] = useState(false);

    // State za editovanje resursa
    const [editResurs, setEditResurs] = useState(null);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editResursData, setEditResursData] = useState({ naziv: '', opis: '', tip: '' });
    const [editModalError, setEditModalError] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);

    // Dodaj state za prikaz inputa
    const [showEditNaziv, setShowEditNaziv] = useState(false);
    const [showEditOpis, setShowEditOpis] = useState(false);

    // Dodaj state za prikaz inputa za modal Dodaj resurs
    const [showAddNaziv, setShowAddNaziv] = useState(false);
    const [showAddOpis, setShowAddOpis] = useState(false);

    // Dodaj state za toast
    const [toast, setToast] = useState({ show: false, message: '', type: '' });
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
    const [avatarSrc, setAvatarSrc] = useState(null);

    // Dodaj state za prikazivanje resursa u dropdown-u
    const [openResursiDropdown, setOpenResursiDropdown] = useState({});

    // State za delete confirmation dialog
    const [deleteDialog, setDeleteDialog] = useState({ open: false, resource: null });

    // State za event cancellation confirmation dialog
    const [cancelEventDialog, setCancelEventDialog] = useState({ open: false, event: null, isDaySpecific: false, dayIndex: null });

    // Funkcija za određivanje avatar-a
    const determineAvatar = (userData) => {
        if (userData?.slika) {
            // Ako postoji slika u bazi, koristi je
            // Proveri da li je base64 string i dodaj prefiks ako je potreban
            let imageSrc = userData.slika;
            if (imageSrc && !imageSrc.startsWith('data:image') && !imageSrc.startsWith('http')) {
                // Ako je base64 string bez prefiksa, dodaj ga
                imageSrc = `data:image/jpeg;base64,${imageSrc}`;
            }
            setAvatarSrc(imageSrc);
        } else if (userData?.pol) {
            // Ako nema slike, proveri pol
            switch (userData.pol) {
                case t('supplier_dashboard.gender.male'):
                    setAvatarSrc(maleAvatar);
                    break;
                case t('supplier_dashboard.gender.female'):
                    setAvatarSrc(womanAvatar);
                    break;
                case t('supplier_dashboard.gender.unknown'):
                default:
                    setAvatarSrc(profileAvatar);
                    break;
            }
        } else {
            // Ako nema ni slike ni pola, koristi default
            setAvatarSrc(profileAvatar);
        }
    };

    // Premesti fetchUserData ovde
    const fetchUserData = async () => {
        try {
            const token = authService.getToken();
            const payload = authService.decodeToken(token);
            const userId = payload?.id || payload?.userId;
            if (!userId) {
                setError(t('supplier_dashboard.errors.no_user_id'));
                return;
            }
            const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!response.ok) {
                throw new Error(t('supplier_dashboard.errors.fetch_user'));
            }
            const userData = await response.json();
            setUser(userData);
            determineAvatar(userData);
            // Fetch applied events
            if (userData?.prijavljeniEventovi && userData.prijavljeniEventovi.length > 0) {
              setLoadingApplied(true);
              try {
                const res = await fetch(`${config.BACKEND_BASE_URL}/api/event/applied-for-user/${userData.id}`, {
                  method: 'GET',
                  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                  const data = await res.json();
                  setAppliedEvents(data);
                } else {
                  setAppliedEvents([]);
                }
              } catch {
                setAppliedEvents([]);
              } finally {
                setLoadingApplied(false);
              }
            } else {
              setAppliedEvents([]);
            }
        } catch (error) {
            setError(t('supplier_dashboard.errors.loading_data'));
            console.error('Error fetching user data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUserData();
        if (localStorage.getItem('profileEdited') === '1') {
          setSnackbar({ open: true, message: t('supplier_dashboard.profile.edit_success'), severity: 'success' });
          localStorage.removeItem('profileEdited');
        }
    }, []);

    // Automatski postavi selektovani dan kada je prijavljen samo jedan dan
    useEffect(() => {
        if (appliedEvents.length > 0 && user?.id) {
            const newSelectedDayByEvent = {};
            appliedEvents.forEach(ev => {
                const dani = ev.Dani || ev.dani || [];
                const prijavljeniDani = dani.filter(dan => 
                  (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci) && 
                  (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci).includes(user?.id)
                );
                if (prijavljeniDani.length === 1) {
                    const danIndex = dani.findIndex(d => d === prijavljeniDani[0]);
                    if (danIndex !== -1) {
                        newSelectedDayByEvent[ev.Id || ev.id] = danIndex;
                    }
                }
            });
            // Ukloni selektovane dane za događaje koji više ne postoje ili nemaju prijavljene dane
            const filteredEvents = appliedEvents.filter(ev => {
                const dani = ev.Dani || ev.dani || [];
                const prijavljeniDani = dani.filter(dan => 
                  (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci) && 
                  (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci).includes(user?.id)
                );
                return prijavljeniDani.length > 0;
            });
            
            const validEventIds = filteredEvents.map(ev => ev.Id || ev.id);
            setSelectedDayByEvent(prev => {
                const cleaned = {};
                Object.keys(prev).forEach(key => {
                    if (validEventIds.includes(key)) {
                        cleaned[key] = prev[key];
                    }
                });
                return { ...cleaned, ...newSelectedDayByEvent };
            });
        }
    }, [appliedEvents, user?.id]);

    const handleEditProfile = () => {
        navigate('/profile/supplier');
    };

    const isValidObjectId = (id) => typeof id === 'string' && id.length === 24 && /^[a-fA-F0-9]+$/.test(id);
    // Dodaj resurs
    const handleAddResurs = async () => {
      setModalError('');
      if (!newResurs.naziv || !newResurs.tip) {
        setModalError(t('supplier_dashboard.errors.required_fields'));
        return;
      }
      const token = authService.getToken();
      const payload = authService.decodeToken(token);
      const userId = payload?.id || payload?.userId;
      if (!isValidObjectId(userId)) {
        setModalError(t('supplier_dashboard.errors.invalid_supplier_id'));
        return;
      }
      setAdding(true);
      try {
        // Kreiraj resurs u bazi
        const payload = {
          Naziv: newResurs.naziv,
          Opis: newResurs.opis || '',
          Tip: kategorijaMapiranje[newResurs.tip] || newResurs.tip || '', // Koristi srpski naziv kategorije
          VlasnikId: userId,
          Slika: '',
          Kategorija: '',
          DatumOd: new Date().toISOString(),
          DatumDo: new Date().toISOString(),
          Dostupnost: true
        };
        const res = await fetch(`${config.BACKEND_BASE_URL}/api/Resource`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
                    if (!res.ok) throw new Error(t('supplier_dashboard.errors.create_resource'));
        const created = await res.json();
        // Dodaj resurs u KreiraniResursi korisnika
        const newResourceId = created._id || created.Id;
        const patchPayload = { KreiraniResursi: [...(user.KreiraniResursi || []), newResourceId] };
        const patchRes = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(patchPayload)
        });
                    if (!patchRes.ok) throw new Error(t('supplier_dashboard.errors.update_user'));
        setModalOpen(false);
        setNewResurs({ naziv: '', opis: '', tip: '' });
        showToast(t('supplier_dashboard.success.resource_added'), 'success');
        fetchUserData();
      } catch (e) {
        setModalError(t('supplier_dashboard.errors.add_resource'));
      } finally {
        setAdding(false);
      }
    };

    // Zameni deleteResourcesForEventOrDay sa updateEventRemoveSupplierResources
    const updateEventRemoveSupplierResources = async (eventId, userId, dayIdx = null) => {
      try {
        // 1. Dohvati ceo event
        const eventRes = await fetch(`${config.BACKEND_BASE_URL}/api/Event/${eventId}`);
        if (!eventRes.ok) return;
        const event = await eventRes.json();
        if (!event || !event.resursi) return;
        let newResursi = [];
        if (dayIdx !== null && event.dani && event.dani[dayIdx]) {
          // Ukloni resurse za taj dan
          const dan = event.dani[dayIdx];
          const danDatum = new Date(dan.datum || dan.Datum).toISOString().slice(0, 10);
          newResursi = event.resursi.filter(r => {
            if ((r.vlasnikId || r.VlasnikId) !== userId) return true;
            // Ako je moj resurs, proveri da li je vezan za taj dan
            if (r.datumOd && r.datumDo) {
              return !(danDatum >= r.datumOd.slice(0, 10) && danDatum <= r.datumDo.slice(0, 10));
            }
            return true;
          });
        } else {
          // Ukloni sve resurse za ceo event
          newResursi = event.resursi.filter(r => (r.vlasnikId || r.VlasnikId) !== userId);
        }
        // 2. Pošalji PATCH sa ažuriranim resursima
        await fetch(`${config.BACKEND_BASE_URL}/api/Event/${eventId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resursi: newResursi })
        });
      } catch (e) {
                    console.error(t('supplier_dashboard.errors.update_event_delete_resource'), e);
      }
    };

    const updateEventAndUserOnCancel = async (eventId, userId, dayIdx = null) => {
      try {
        // 1. Dohvati ceo event
        const eventRes = await fetch(`${config.BACKEND_BASE_URL}/api/Event/${eventId}`);
        if (!eventRes.ok) return;
        const event = await eventRes.json();
        if (!event) return;
        // 2. Dohvati usera
        const userRes = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}`);
        if (!userRes.ok) return;
        const user = await userRes.json();
        if (!user) return;
        // --- EVENT PATCH ---
        // a) Resursi
        let newResursi = [];
        if (event.resursi) {
          if (dayIdx !== null && event.dani && event.dani[dayIdx]) {
            // Otkazivanje za jedan dan - proveri da li resurs još uvek treba za druge dane
            const dan = event.dani[dayIdx];
            const danDatum = new Date(dan.datum || dan.Datum).toISOString().slice(0, 10);
            
            newResursi = event.resursi.filter(r => {
              // Ako resurs nije od ovog korisnika, zadrži ga
              if ((r.vlasnikId || r.VlasnikId) !== userId) return true;
              
              // Ako resurs nema datum, zadrži ga
              if (!r.datumOd || !r.datumDo) return true;
              
              // Proveri da li se ovaj resurs poklapa sa datumom koji se otkazuje
              const poklapaSeSaOtkazanimDanom = danDatum >= r.datumOd.slice(0, 10) && danDatum <= r.datumDo.slice(0, 10);
              
              if (!poklapaSeSaOtkazanimDanom) return true; // Resurs se ne poklapa sa otkazanim danom
              
              // Resurs se poklapa sa otkazanim danom - proveri da li je potreban za druge dane
              const potrebanZaDrugeDane = event.dani.some((d, idx) => {
                if (idx === dayIdx) return false; // Preskoči otkazani dan
                
                const drugiDanDatum = new Date(d.datum || d.Datum).toISOString().slice(0, 10);
                const poklapaSeSaDrugimDanom = drugiDanDatum >= r.datumOd.slice(0, 10) && drugiDanDatum <= r.datumDo.slice(0, 10);
                
                // Proveri da li je korisnik prijavljen na ovaj drugi dan
                const prijavljenNaDrugiDan = (d.PrijavljeniDobavljaci || d.prijavljeniDobavljaci) && 
                  (d.PrijavljeniDobavljaci || d.prijavljeniDobavljaci).includes(userId);
                
                return poklapaSeSaDrugimDanom && prijavljenNaDrugiDan;
              });
              
              return potrebanZaDrugeDane; // Zadrži resurs ako je potreban za druge dane
            });
          } else {
            // Otkazivanje za sve dane - ukloni sve resurse korisnika
            newResursi = event.resursi.filter(r => (r.vlasnikId || r.VlasnikId) !== userId);
          }
        }
                    // b) PrijavljeniDobavljaci
            let newPrijavljeniDobavljaci = (event.PrijavljeniDobavljaci || []).filter(id => id !== userId);
        // c) Dani
        let newDani = event.dani ? [...event.dani] : [];
        if (dayIdx !== null && newDani[dayIdx]) {
          // Samo za jedan dan
          newDani[dayIdx] = {
            ...newDani[dayIdx],
              prijavljeniDobavljaci: (newDani[dayIdx].PrijavljeniDobavljaci || []).filter(id => id !== userId),
              prijavljeniResursi: (newDani[dayIdx].PrijavljeniResursi || []).filter(r => r.SupplierId !== userId)
          };
        } else {
          // Za sve dane
          newDani = newDani.map(dan => ({
            ...dan,
              prijavljeniDobavljaci: (dan.PrijavljeniDobavljaci || []).filter(id => id !== userId),
              prijavljeniResursi: (dan.PrijavljeniResursi || []).filter(r => r.SupplierId !== userId)
          }));
        }
        // PATCH event
        await fetch(`${config.BACKEND_BASE_URL}/api/Event/${eventId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resursi: newResursi,
            prijavljeniDobavljaci: newPrijavljeniDobavljaci,
            dani: newDani
          })
        });
        
        // --- USER PATCH ---
        // Proveri da li korisnik još uvek ima prijavljene dane za ovaj događaj
        // Koristi newDani jer je to već ažurirana lista dana bez otkazanog dana
        const josPrijava = newDani.some(dan => 
          (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci) && 
          (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci).includes(userId)
        );
        
        // Ukloni događaj iz PrijavljeniEventovi samo ako korisnik više nema prijavljene dane
        if (!josPrijava) {
          const newPrijavljeniEventovi = (user.prijavljeniEventovi || []).filter(eid => eid !== eventId);
          
          const userPatchResponse = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prijavljeniEventovi: newPrijavljeniEventovi })
          });
          
          if (userPatchResponse.ok) {
          } else {
            const errorData = await userPatchResponse.text();
            console.error(t('supplier_dashboard.errors.patch_user'), userPatchResponse.status, errorData);
          }
        } else {
        }
        
        // Ažuriraj podatke
        fetchUserData();
      } catch (e) {
        console.error(t('supplier_dashboard.errors.update_event_user_delete_links'), e);
      }
    };

    // Izmeni handleCancelApplication:
    const handleCancelApplication = async (eventId) => {
      try {
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}/otkazi-prijavu/${eventId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
          const data = await response.json();
          alert(data.message || t('supplier_dashboard.errors.cancel_error'));
          return;
        }
        
        // Obriši sve resurse za taj događaj
        await updateEventRemoveSupplierResources(eventId, userId, null);
        
        fetchUserData();
        
        setToast({ show: true, message: t('supplier_dashboard.success.cancel_event'), type: 'success' });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
      } catch (e) {
        console.error(t('supplier_dashboard.errors.cancel_application'), e);
        alert(t('supplier_dashboard.errors.cancel_error'));
      }
    };

    // Funkcija za otvaranje edit modala
    const handleOpenEditModal = async (resurs) => {
      setEditModalError('');
      setEditModalOpen(false);
      try {
        const token = authService.getToken();
        const resId = resurs.id || resurs.Id;
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/Resource/${resId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) throw new Error(t('supplier_dashboard.errors.fetch_resource'));
        const freshRes = await response.json();
        setEditResurs(freshRes);
        setEditResursData({
          naziv: freshRes.naziv || freshRes.Naziv || '',
          opis: freshRes.opis || freshRes.Opis || '',
          tip: obrnutoKategorijaMapiranje[freshRes.tip || freshRes.Tip] || freshRes.tip || freshRes.Tip || '', // Prikaži prevedenu kategoriju
        });
        setEditModalOpen(true);
      } catch (e) {
        setEditModalError(t('supplier_dashboard.errors.fetch_resource_data'));
      }
    };
    // Funkcija za update resursa
    const handleUpdateResurs = async () => {
      setEditModalError('');
      if (!editResursData.naziv || !editResursData.tip) {
        setEditModalError(t('supplier_dashboard.errors.required_fields'));
        return;
      }
      const token = authService.getToken();
      setSavingEdit(true);
      try {
        const finalOpis = editResursData.opis;
        const payload = {
          Id: editResurs.id || editResurs.Id,
          Naziv: editResursData.naziv,
          Opis: finalOpis,
          Tip: kategorijaMapiranje[editResursData.tip] || editResursData.tip || '', // Koristi srpski naziv kategorije
          VlasnikId: editResurs.vlasnikId || editResurs.VlasnikId || user?.id || user?.Id || '',
          Slika: editResurs.slika || editResurs.Slika || '',
          Kategorija: editResurs.kategorija || editResurs.Kategorija || '',
          DatumOd: editResurs.datumOd || editResurs.DatumOd || new Date().toISOString(),
          DatumDo: editResurs.datumDo || editResurs.DatumDo || new Date().toISOString(),
          Dostupnost: typeof editResurs.dostupnost !== 'undefined' ? editResurs.dostupnost : (typeof editResurs.Dostupnost !== 'undefined' ? editResurs.Dostupnost : true)
        };
        const res = await fetch(`${config.BACKEND_BASE_URL}/api/Resource/${editResurs.id || editResurs.Id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(t('supplier_dashboard.errors.update_resource'));
        setEditModalOpen(false);
        setEditResurs(null);
        showToast(t('supplier_dashboard.success.resource_updated'), 'success');
        fetchUserData();
      } catch (e) {
        setEditModalError(t('supplier_dashboard.errors.update_resource'));
      } finally {
        setSavingEdit(false);
      }
    };

    // Dodaj handler za brisanje resursa
    const handleDeleteResurs = async (resurs) => {
      setDeleteDialog({ open: true, resource: resurs });
    };

    // Handler za zatvaranje delete dialog-a
    const handleDeleteDialogClose = () => {
      setDeleteDialog({ open: false, resource: null });
    };

    // Handler za potvrdu brisanja resursa
    const handleDeleteConfirm = async () => {
      if (!deleteDialog.resource) return;
      
      try {
        const token = authService.getToken();
        const resourceId = deleteDialog.resource.id || deleteDialog.resource.Id;
        // Obrisi resurs iz baze - ovo će automatski obrisati i iz KreiraniResursi korisnika
        const res = await fetch(`${config.BACKEND_BASE_URL}/api/Resource/${resourceId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) {
          throw new Error(t('supplier_dashboard.errors.delete_resource'));
        }
        
        // Ažuriraj podatke
        fetchUserData();
        setToast({ show: true, message: t('supplier_dashboard.success.resource_deleted'), type: 'success' });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
      } catch (e) {
        console.error(t('supplier_dashboard.errors.delete_resource'), e);
        setToast({ show: true, message: t('supplier_dashboard.errors.delete_resource'), type: 'error' });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
      } finally {
        handleDeleteDialogClose();
      }
    };

    // Handler za otvaranje event cancellation dialog-a
    const handleCancelEventClick = (event) => {
      setCancelEventDialog({ open: true, event, isDaySpecific: false });
    };

    // Handler za zatvaranje event cancellation dialog-a
    const handleCancelEventDialogClose = () => {
      setCancelEventDialog({ open: false, event: null, isDaySpecific: false, dayIndex: null });
    };

    // Handler za potvrdu otkazivanja prijave na događaj
    const handleCancelEventConfirm = async () => {
      if (!cancelEventDialog.event) return;
      
      try {
        const token = authService.getToken();
        const payload = authService.decodeToken(token);
        const userId = payload?.id || payload?.userId;
        
        if (cancelEventDialog.isDaySpecific) {
          // Otkazivanje za određeni dan
          await updateEventAndUserOnCancel(cancelEventDialog.event.Id || cancelEventDialog.event.id, userId, cancelEventDialog.dayIndex);
          fetchUserData();
          setToast({ show: true, message: 'Uspešno ste otkazali prijavu za dan!', type: 'success' });
          setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
        } else {
          // Otkazivanje za ceo događaj
          const response = await fetch(`${config.BACKEND_BASE_URL}/api/User/${userId}/otkazi-prijavu/${cancelEventDialog.event.Id || cancelEventDialog.event.id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
          });
          
          if (!response.ok) {
            const data = await response.json();
            setToast({ show: true, message: data.message || t('supplier_dashboard.errors.cancel_error'), type: 'error' });
            setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
            return;
          }
          
          // Obriši sve resurse za taj događaj
          await updateEventRemoveSupplierResources(cancelEventDialog.event.Id || cancelEventDialog.event.id, userId, null);
          
          fetchUserData();
          
          setToast({ show: true, message: t('supplier_dashboard.success.cancel_event'), type: 'success' });
          setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
        }
      } catch (e) {
        console.error(t('supplier_dashboard.errors.cancel_application'), e);
        setToast({ show: true, message: t('supplier_dashboard.errors.cancel_error'), type: 'error' });
        setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
      } finally {
        handleCancelEventDialogClose();
      }
    };

    // Funkcija za prikaz toast-a
    const showToast = (message, type = 'success') => {
      setToast({ show: true, message, type });
      setTimeout(() => setToast({ show: false, message: '', type: '' }), 2000);
    };

    // Prikaži loading spinner dok se učitavaju podaci
    if (loading) {
        return (
            <div className="dashboard-container" style={{ overflow: 'visible' }}>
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
                        text={t('common.loading')}
                        showText={true}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-container" style={{ overflow: 'visible' }}>
            {snackbar.open && (
              <Snackbar
                open={snackbar.open}
                autoHideDuration={2000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
              >
                <Alert
                  onClose={() => setSnackbar({ ...snackbar, open: false })}
                  severity={snackbar.severity}
                  className="snackbar-alert"
                  sx={{ width: '100%' }}
                >
                  {snackbar.message}
                </Alert>
              </Snackbar>
            )}
            {/* Profil */}
            <div className="profile-card left-align">
                <div className="profile-info">
                    {avatarSrc ? (
                        <img 
                            src={avatarSrc} 
                            alt={t('profile.profile_image')} 
                            className="profile-icon"
                            style={{ borderRadius: '50%', width: '60px', height: '60px', objectFit: 'cover' }}
                        />
                    ) : (
                        <FaUserCircle className="profile-icon" />
                    )}
                    <div className="profile-text">
                        {user?.organizacija && user.organizacija.naziv && user.organizacija.naziv !== '/' && user.organizacija.naziv.trim() !== '' ? (
                          <>
                            <h2 className="profile-name">{user.organizacija.naziv}</h2>
                            <p className="profile-role">
                              {user.organizacija.pib ? `PIB: ${user.organizacija.pib}` : (user.organizacija.opis || user.organizacija.kategorija || t('profile.company'))}
                            </p>
                          </>
                        ) : (
                          <>
                            <h2 className="profile-name">{user?.ime} {user?.prezime}</h2>
                            <p className="profile-role">{t('profile.email')}: {user?.email}</p>
                          </>
                        )}
                    </div>
                </div>
                <button className="edit-button" onClick={handleEditProfile} style={{ border: 'none' }} sx={{ '&:focus': { border: 'none', outline: 'none' }, '&:active': { border: 'none' }, '&:hover': { border: 'none' } }}>{t('profile.editProfile')}</button>
            </div>

            {/* NAVBAR/TABBAR */}
            <div className="dashboard-navbar">
                <button className={`dashboard-tab${activeTab === 'events' ? ' tab-active' : ''}`} onClick={() => setActiveTab('events')} style={{ border: 'none' }} sx={{ '&:focus': { border: 'none', outline: 'none' }, '&:active': { border: 'none' }, '&:hover': { border: 'none' } }}>
                    <FaCalendarAlt style={{marginRight: 8, verticalAlign: 'middle'}} /> {t('supplier_dashboard.tabs.events')}
                </button>
                <button className={`dashboard-tab${activeTab === 'resources' ? ' tab-active' : ''}`} onClick={() => setActiveTab('resources')} style={{ border: 'none' }} sx={{ '&:focus': { border: 'none', outline: 'none' }, '&:active': { border: 'none' }, '&:hover': { border: 'none' } }}>
                    <FaBox style={{marginRight: 8, verticalAlign: 'middle'}} /> {t('supplier_dashboard.tabs.resources')}
                </button>
                <button className={`dashboard-tab${activeTab === 'applied' ? ' tab-active' : ''}`} onClick={() => setActiveTab('applied')} style={{ border: 'none' }} sx={{ '&:focus': { border: 'none', outline: 'none' }, '&:active': { border: 'none' }, '&:hover': { border: 'none' } }}>
                    <FaCheckCircle style={{marginRight: 8, verticalAlign: 'middle'}} /> {t('supplier_dashboard.tabs.applied')}
                </button>
            </div>

            {/* SVE SEKCIJE IZ NAVBARA */}
            <div className="content-section left-align" style={{ overflow: 'visible' }}>
                {/* Dogadjaji sekcija */}
                {activeTab === 'events' && <UpcomingEventsWithFilters userId={user?.id} onApplied={fetchUserData} appliedEventIds={user?.prijavljeniEventovi || user?.PrijavljeniEventovi || []} />}

                {/* Resursi sekcija */}
                {activeTab === 'resources' && (
                    <div className="events-list" style={{marginTop: '2rem'}}>
                        <div className="resources-header">
                            <button className="dodaj-resurs" onClick={() => setModalOpen(true)} style={{ border: 'none' }} sx={{ border: 'none !important', '&:focus': { border: 'none !important', outline: 'none !important' }, '&:active': { border: 'none !important' }, '&:hover': { border: 'none !important' }, '&.dodaj-resurs': { border: 'none !important' } }}><FaPlus style={{ marginRight: '6px' }} /> {t('resources.add')}</button>
                        </div>
                        <div className='resursi-lista'>
                          {user?.kreiraniResursi && user.kreiraniResursi.length > 0 ? (
                            user.kreiraniResursi.map((resurs, idx) => (
                              <div className='resursi-card' key={resurs.id || idx} style={{
                                background: '#fff',
                                borderRadius: 12,
                                padding: '20px',
                                marginBottom: '16px',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                                border: '1px solid #e5e7eb',
                                transition: 'all 0.2s ease',
                                position: 'relative'
                              }}>
                                <div style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  marginBottom: '12px'
                                }}>
                                  <div style={{ flex: 1 }}>
                                    <h3 style={{
                                      margin: '0 0 8px 0',
                                      fontSize: '18px',
                                      fontWeight: '600',
                                      color: '#1f2937'
                                    }}>
                                      {resurs.naziv || resurs.Naziv || 'Bez naziva'}
                                    </h3>
                                    {resurs.opis && (
                                      <p style={{
                                        margin: '0 0 12px 0',
                                        fontSize: '14px',
                                        color: '#6b7280',
                                        lineHeight: '1.4'
                                      }}>
                                        {resurs.opis}
                                      </p>
                                    )}
                                    <div style={{
                                      display: 'inline-block',
                                      background: '#f3f4f6',
                                      color: '#374151',
                                      padding: '4px 12px',
                                      borderRadius: '20px',
                                      fontSize: '12px',
                                      fontWeight: '500'
                                    }}>
                                      {obrnutoKategorijaMapiranje[resurs.Tip || resurs.tip] || resurs.Tip || resurs.tip || 'Resurs'}
                                    </div>
                                  </div>
                                  <div style={{
                                    display: 'flex',
                                    gap: '8px',
                                    alignItems: 'center'
                                  }}>
                                    <button
                                      onClick={() => handleOpenEditModal(resurs)}
                                      style={{
                                        background: '#3b82f6',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: 6,
                                        padding: '6px 12px',
                                        fontSize: '13px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        transition: 'background 0.2s',
                                        outline: 'none'
                                      }}
                                      sx={{ border: 'none !important', '&:focus': { border: 'none !important', outline: 'none !important' }, '&:active': { border: 'none !important' }, '&:hover': { border: 'none !important' } }}
                                      onMouseOver={e => e.currentTarget.style.background = '#2563eb'}
                                      onMouseOut={e => e.currentTarget.style.background = '#3b82f6'}
                                    >
                                      {t('supplier_dashboard.resources.edit')}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteResurs(resurs)}
                                      style={{
                                        background: '#fef2f2',
                                        color: '#dc2626',
                                        border: 'none',
                                        borderRadius: 6,
                                        padding: '6px 12px',
                                        fontSize: '13px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        outline: 'none'
                                      }}
                                      sx={{ border: 'none !important', '&:focus': { border: 'none', outline: 'none' }, '&:active': { border: 'none' }, '&:hover': { border: 'none' } }}
                                      onMouseOver={e => {
                                        e.currentTarget.style.background = '#fee2e2';
                                        e.currentTarget.style.borderColor = '#fca5a5';
                                      }}
                                      onMouseOut={e => {
                                        e.currentTarget.style.background = '#fef2f2';
                                        e.currentTarget.style.borderColor = '#fecaca';
                                      }}
                                    >
                                      {t('supplier_dashboard.resources.delete')}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div style={{
                              textAlign: 'center',
                              color: '#9ca3af',
                              fontSize: '16px',
                              padding: '3rem 0',
                              background: '#f9fafb',
                              borderRadius: 12,
                              border: '2px dashed #d1d5db'
                            }}>
                              <FaBox style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
                              <div>{t('supplier_dashboard.resources.empty_title')}</div>
                              <div style={{ fontSize: '14px', marginTop: '8px', opacity: 0.7 }}>
                                {t('supplier_dashboard.resources.empty_hint')}
                              </div>
                            </div>
                          )}
                        </div>
                    </div>
                )}

                {/* Prijavljeni događaji sekcija */}
                {activeTab === 'applied' && (
                  <div className="events-list" style={{marginTop: '2rem', width: '100%', background: '#fff', borderRadius: 16, boxShadow: '0 2px 12px rgba(79, 70, 229, 0.07)', padding: '2rem 1.5rem 2.5rem 1.5rem'}}>
                    <input
                      type="text"
                      placeholder={t('supplier_dashboard.applied.search_placeholder')}
                      value={searchApplied}
                      onChange={e => setSearchApplied(e.target.value)}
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
                    {loadingApplied ? (
                      <div style={{textAlign: 'center', color: '#888'}}>{t('common.loading')}</div>
                    ) : (() => {
                        const filteredEvents = appliedEvents
                          .map((ev, idx) => {
                            const naziv = ev.Naziv || ev.naziv || 'Bez naziva';
                            const lokacije = ev.Lokacije || ev.lokacije || [];
                            const grad = (lokacije.length > 0 && (lokacije[0].Grad || lokacije[0].grad)) ? (lokacije[0].Grad || lokacije[0].grad) : 'N/A';
                            const dani = ev.Dani || ev.dani || [];
                            // Prikazuj samo datume dana na koje je korisnik prijavljen
                            const prijavljeniDani = dani.filter(dan => 
                              (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci) && 
                              (dan.PrijavljeniDobavljaci || dan.prijavljeniDobavljaci).includes(user?.id)
                            );
                            return { ev, naziv, lokacije, grad, dani, prijavljeniDani };
                          })
                          .filter(({ prijavljeniDani }) => prijavljeniDani.length > 0); // Filtriraj samo događaje sa prijavljenim danima
                        
                        if (filteredEvents.length === 0) {
                          return (
                            <div style={{textAlign: 'center', color: '#aaa', fontSize: '1.1em', padding: '2rem 0'}}>
                              <span style={{fontSize: '2em'}}>😔</span><br/>
                              {t('supplier_dashboard.applied.empty')}
                            </div>
                          );
                        }
                        
                        return (
                          <ul style={{listStyle: 'none', padding: 0, margin: 0, width: '100%'}}>
                            {filteredEvents.map(({ ev, naziv, lokacije, grad, dani, prijavljeniDani }, idx) => {
                            return (
                              <li key={ev.Id || ev.id} className="event-card event-card-animate" style={{animationDelay: `${idx * 60}ms`, overflow: 'visible'}}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                                  <div style={{ fontWeight: 'bold', fontSize: '1.1em', marginBottom: 8 }}>{naziv}</div>
                                  <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <FaMapMarkerAlt style={{ color: '#222' }} />
                                    {grad}
                                  </div>
                                  {/* Prikaz resursa iznad dropdown-a za dane */}
                                  <div style={{ fontWeight: 500, marginBottom: 4, position: 'relative', width: '100%' }}>
                                    <div style={{ position: 'relative', display: 'inline-block', width: 'auto' }}>
                                      <button
                                        type="button"
                                        style={{
                                          width: 154,
                                          textAlign: 'left',
                                          padding: '8px 32px 8px 36px',
                                          borderRadius: 8,
                                          border: '1.5px solid #a78bfa',
                                          background: '#f8f7ff',
                                          cursor: 'pointer',
                                          fontWeight: 600,
                                          fontSize: '1em',
                                          boxShadow: openResursiDropdown?.[ev.Id || ev.id] ? '0 2px 8px rgba(108,58,215,0.07)' : 'none',
                                          color: '#222',
                                          transition: 'border 0.18s, box-shadow 0.18s',
                                          outline: 'none',
                                          position: 'relative',
                                          marginLeft: 0
                                        }}
                                        sx={{ '&:focus': { border: '1.5px solid #6c3ad7', outline: 'none' }, '&:active': { border: '1.5px solid #a78bfa' }, '&:hover': { border: '1.5px solid #a78bfa' } }}
                                        onClick={() => setOpenResursiDropdown(prev => ({ ...prev, [ev.Id || ev.id]: !prev[ev.Id || ev.id] }))}
                                        onFocus={e => e.target.style.border = '1.5px solid #6c3ad7'}
                                        onBlur={e => e.target.style.border = '1.5px solid #a78bfa'}
                                      >
                                        <span style={{ color: '#222', fontWeight: 700 }}>{t('supplier_dashboard.applied.resources')}</span>
                                        <FaChevronDown style={{
                                          position: 'absolute',
                                          right: 12,
                                          top: '50%',
                                          transform: `translateY(-50%)${openResursiDropdown?.[ev.Id || ev.id] ? ' rotate(180deg)' : ''}`,
                                          pointerEvents: 'none',
                                          color: '#222',
                                          fontWeight: 400,
                                          fontSize: 15,
                                          transition: 'transform 0.2s'
                                        }} />
                                      </button>
                                      {openResursiDropdown?.[ev.Id || ev.id] && (
                                        <div style={{
                                          position: 'absolute',
                                          top: 44,
                                          left: 0,
                                          background: '#fff',
                                          border: '1.5px solid #a78bfa',
                                          borderRadius: 8,
                                          boxShadow: '0 2px 8px rgba(108,58,215,0.07)',
                                          padding: 8,
                                          width: 120,
                                          maxHeight: '250px',
                                          overflowY: 'auto',
                                          marginTop: 2,
                                          zIndex: 3000,
                                          color: '#222',
                                          fontWeight: 600,
                                          fontSize: '1em'
                                        }}>
                                                                                    {(() => {
                                            const selectedIdx = selectedDayByEvent[ev.Id || ev.id];
                                            let prikazaniResursi = [];
                                            if (selectedIdx !== undefined && selectedIdx !== "") {
                                              const dan = dani[selectedIdx];
                                              if (dan && (dan.PrijavljeniResursi || dan.prijavljeniResursi)) {
                                                const prijavljeniResursi = dan.PrijavljeniResursi || dan.prijavljeniResursi || [];
                                                const prijavljeniResursiIds = prijavljeniResursi
                                                  .filter(r => String(r.supplierId || r.SupplierId) === String(user?.id))
                                                  .map(r => String(r.resourceId || r.ResourceId));
                                                prikazaniResursi = (ev.Resursi || ev.resursi || []).filter(r =>
                                                  prijavljeniResursiIds.includes(String(r.Id || r.id))
                                                );
                                              }
                                            }
                                            if (prikazaniResursi.length > 0) {
                                              return (
                                                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                                  {prikazaniResursi.map((res, idx) => (
                                                    <li key={res.id || res.Id || idx} style={{ color: '#222', marginBottom: 4, fontWeight: 500 }}>
                                                      {res.Naziv || res.naziv || res.tip || res.Tip || 'Resurs'}
                                                    </li>
                                                  ))}
                                                </ul>
                                              );
                                            } else {
                                              return <span style={{ color: '#888' }}>{t('supplier_dashboard.applied.no_resources_selected_for_day')}</span>;
                                            }
                                          })()}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  {/* Prikaz samo prijavljenih dana */}
                                  <div style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <div style={{ position: 'relative', display: 'inline-block', marginLeft: 0 }}>
                                      <FaRegCalendarCheck style={{
                                        position: 'absolute',
                                        left: 10,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#222',
                                        fontSize: 17,
                                        pointerEvents: 'none',
                                        zIndex: 2
                                      }} />
                                                                             <select
                                         value={selectedDayByEvent[ev.Id || ev.id] ?? ''}
                                         onChange={e => setSelectedDayByEvent(prev => ({ ...prev, [ev.Id || ev.id]: e.target.value }))}
                                        style={{
                                          padding: '8px 32px 8px 36px',
                                          borderRadius: 8,
                                          border: '1.5px solid #a78bfa',
                                          background: '#f8f7ff',
                                          color: '#222',
                                          fontWeight: 600,
                                          fontSize: '1em',
                                          outline: 'none',
                                          appearance: 'none',
                                          minWidth: 120,
                                          boxShadow: '0 2px 8px rgba(108,58,215,0.07)',
                                          cursor: 'pointer',
                                          transition: 'border 0.18s, box-shadow 0.18s',
                                        }}
                                        onFocus={e => e.target.style.border = '1.5px solid #6c3ad7'}
                                        onBlur={e => e.target.style.border = '1.5px solid #a78bfa'}
                                      >
                                        <option value="" disabled>{t('supplier_dashboard.applied.select_day')}</option>
                                        {prijavljeniDani.map((dan) => {
                                          const originalIdx = dani.findIndex(d => d === dan);
                                          const datumObj = new Date(dan.Datum || dan.datum);
                                          return (
                                            <option key={originalIdx} value={originalIdx}>
                                              {datumObj.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                            </option>
                                          );
                                        })}
                                      </select>
                                      <FaChevronDown style={{
                                        position: 'absolute',
                                        right: 12,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        pointerEvents: 'none',
                                        color: '#222',
                                        fontWeight: 400,
                                        fontSize: 15
                                      }} />
                                    </div>
                                  </div>
                                </div>
                                {/* Dugme za otkazivanje prijave za određeni dan */}
                                <button
                                  style={{
                                    marginTop: 8,
                                    padding: '6px 18px',
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    border: 'none',
                                    borderRadius: 6,
                                    fontWeight: 600,
                                    fontSize: 15,
                                    cursor: 'pointer',
                                    transition: 'all 0.18s',
                                    opacity: 1
                                  }}
                                  sx={{ border: 'none !important', '&:focus': { border: 'none !important', outline: 'none !important' }, '&:active': { border: 'none !important' }, '&:hover': { border: 'none !important' } }}
                                  onClick={() => {
                                    const selectedIdx = selectedDayByEvent[ev.Id || ev.id];
                                    if (selectedIdx !== undefined && selectedIdx !== "") {
                                      // Prikaži confirmation dialog umesto direktnog otkazivanja
                                      setCancelEventDialog({ 
                                        open: true, 
                                        event: ev, 
                                        isDaySpecific: true, 
                                        dayIndex: selectedIdx 
                                      });
                                    }
                                  }}
                                >
                                  {t('supplier_dashboard.applied.cancel_application')}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    })()}
                  </div>
                )}
            </div>
            {/* MODAL ZA DODAVANJE RESURSA - sada van sekcija, na vrhu DOM-a */}
            <Modal
              isOpen={modalOpen}
              onRequestClose={() => setModalOpen(false)}
              contentLabel={t('supplier_dashboard.modal.add_resource.title')}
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
                  overflowY: 'auto', 
                  margin: 'auto', 
                  borderRadius: 12, 
                  padding: 0, 
                  zIndex: 10000, 
                  color: "#1a1a1a",
                  border: 'none',
                  boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
                  background: '#ffffff'
                }
              }}
            >
                             <div style={{
                 background: '#665EFF',
                 padding: '24px 32px',
                 borderRadius: '12px 12px 0 0',
                 position: 'relative'
               }}>
                 <h2 style={{
                   margin: 0,
                   color: '#ffffff',
                   fontSize: '20px',
                   fontWeight: '600',
                   textAlign: 'center',
                   letterSpacing: '0.5px'
                 }}>
                   {t('supplier_dashboard.modal.add_resource.title')}
                 </h2>
                <button
                  onClick={() => setModalOpen(false)}
                  style={{
                    position: 'absolute',
                    top: 20,
                    right: 20,
                    background: 'rgba(255,255,255,0.1)',
                    border: 'none',
                    borderRadius: '6px',
                    width: '28px',
                    height: '28px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '16px',
                    fontWeight: '400',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                  onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                >
                  ×
                </button>
              </div>
              
              <div style={{ padding: '32px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {/* Naziv resursa */}
                  <div>
                    <div style={{
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}>
                      <label style={{
                        fontWeight: '500', 
                        fontSize: '14px',
                        color: '#374151',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {t('supplier_dashboard.modal.fields.name')}
                      </label>
                        <button
                          onClick={() => setShowAddNaziv(v => !v)}
                          style={{
                            background: showAddNaziv ? '#665EFF' : '#f3f4f6',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '14px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            color: showAddNaziv ? '#ffffff' : '#6b7280',
                            transition: 'all 0.2s ease',
                            fontWeight: '500',
                            outline: 'none'
                          }}
                          onMouseOver={e => e.currentTarget.style.background = showAddNaziv ? '#5a4fd9' : '#e5e7eb'}
                          onMouseOut={e => e.currentTarget.style.background = showAddNaziv ? '#665EFF' : '#f3f4f6'}
                          onFocus={e => e.target.style.outline = 'none'}
                          onBlur={e => e.target.style.outline = 'none'}
                        >
                         {showAddNaziv ? t('supplier_dashboard.common.hide') : t('supplier_dashboard.common.show')}
                       </button>
                    </div>
                    {showAddNaziv && (
                      <input
                        type="text"
                        placeholder={t('supplier_dashboard.modal.placeholders.resource_name')}
                        value={newResurs.naziv}
                        onChange={e => setNewResurs(r => ({ ...r, naziv: e.target.value }))}
                        style={{ 
                          padding: '12px 16px', 
                          borderRadius: '8px', 
                          border: '1px solid #d1d5db', 
                          fontSize: '14px',
                          width: '100%',
                          boxSizing: 'border-box',
                          transition: 'all 0.2s ease',
                          outline: 'none',
                          background: '#ffffff',
                          color: '#000000'
                        }}
                        onFocus={e => e.target.style.borderColor = '#1a1a1a'}
                        onBlur={e => e.target.style.borderColor = '#d1d5db'}
                      />
                    )}
                  </div>

                  {/* Opis resursa */}
                  <div>
                    <div style={{
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      marginBottom: '12px'
                    }}>
                      <label style={{
                        fontWeight: '500', 
                        fontSize: '14px',
                        color: '#374151',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {t('supplier_dashboard.modal.fields.description')}
                      </label>
                        <button
                          onClick={() => setShowAddOpis(v => !v)}
                          style={{
                            background: showAddOpis ? '#665EFF' : '#f3f4f6',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '14px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            color: showAddOpis ? '#ffffff' : '#6b7280',
                            transition: 'all 0.2s ease',
                            fontWeight: '500',
                            outline: 'none'
                          }}
                          onMouseOver={e => e.currentTarget.style.background = showAddOpis ? '#5a4fd9' : '#e5e7eb'}
                          onMouseOut={e => e.currentTarget.style.background = showAddOpis ? '#665EFF' : '#f3f4f6'}
                          onFocus={e => e.target.style.outline = 'none'}
                          onBlur={e => e.target.style.outline = 'none'}
                        >
                          {showAddOpis ? t('supplier_dashboard.common.hide') : t('supplier_dashboard.common.show')}
                        </button>
                    </div>
                    {showAddOpis && (
                      <textarea
                        placeholder={t('supplier_dashboard.modal.placeholders.resource_description')}
                        value={newResurs.opis}
                        onChange={e => setNewResurs(r => ({ ...r, opis: e.target.value }))}
                        style={{ 
                          padding: '12px 16px', 
                          borderRadius: '8px', 
                          border: '1px solid #d1d5db', 
                          minHeight: '80px', 
                          fontSize: '14px',
                          width: '100%',
                          boxSizing: 'border-box',
                          resize: 'vertical',
                          transition: 'all 0.2s ease',
                          outline: 'none',
                          fontFamily: 'inherit',
                          background: '#ffffff',
                          color: '#000000'
                        }}
                        onFocus={e => e.target.style.borderColor = '#1a1a1a'}
                        onBlur={e => e.target.style.borderColor = '#d1d5db'}
                      />
                    )}
                  </div>

                  {/* Kategorija resursa */}
                  <div>
                    <label style={{
                      fontWeight: '500', 
                      fontSize: '14px',
                      color: '#374151',
                      marginBottom: '12px',
                      display: 'block',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {t('supplier_dashboard.modal.fields.category')}
                    </label>
                    <select
                      value={newResurs.tip}
                      onChange={e => setNewResurs(r => ({ ...r, tip: e.target.value }))}
                      style={{ 
                        padding: '12px 16px', 
                        borderRadius: '8px', 
                        border: '1px solid #d1d5db', 
                        fontSize: '14px',
                        width: '100%',
                        boxSizing: 'border-box',
                        background: '#ffffff',
                        color: '#374151',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        outline: 'none'
                      }}
                      onFocus={e => e.target.style.borderColor = '#1a1a1a'}
                      onBlur={e => e.target.style.borderColor = '#d1d5db'}
                    >
                      <option value="">{t('supplier_dashboard.modal.placeholders.select_category')}</option>
                      {dobavljaciKategorijePrikaz.map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>

                  {modalError && (
                    <div style={{ 
                      color: '#dc2626', 
                      fontSize: '13px',
                      background: '#fef2f2',
                      padding: '12px 16px',
                      borderRadius: '6px',
                      border: '1px solid #fecaca',
                      textAlign: 'center'
                    }}>
                      {modalError}
                    </div>
                  )}

                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    gap: '16px', 
                    marginTop: '8px',
                    paddingTop: '24px',
                    borderTop: '1px solid #e5e7eb'
                  }}>
                                         <button 
                       onClick={() => setModalOpen(false)} 
                       disabled={adding} 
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
                      {t('common.cancel')}
                    </button>
                                         <button 
                       onClick={handleAddResurs} 
                       disabled={adding} 
                       style={{ 
                         padding: '12px 24px', 
                         borderRadius: '8px', 
                         border: 'none', 
                         background: '#665EFF', 
                         color: '#ffffff',
                         fontSize: '14px',
                         fontWeight: '500',
                         cursor: adding ? 'not-allowed' : 'pointer',
                         transition: 'all 0.2s ease',
                         flex: 1,
                         opacity: adding ? 0.6 : 1,
                         outline: 'none'
                       }}
                       onMouseOver={e => {
                         if (!adding) {
                           e.currentTarget.style.background = '#5a4fd9';
                         }
                       }}
                       onMouseOut={e => {
                         if (!adding) {
                           e.currentTarget.style.background = '#665EFF';
                         }
                       }}
                       onFocus={e => e.target.style.outline = 'none'}
                       onBlur={e => e.target.style.outline = 'none'}
                     >
                       {adding ? t('supplier_dashboard.modal.adding') : t('supplier_dashboard.modal.add')}
                     </button>
                  </div>
                </div>
              </div>
            </Modal>
            {/* MODAL ZA IZMENU RESURSA */}
            <Modal
              isOpen={editModalOpen}
              onRequestClose={() => setEditModalOpen(false)}
              contentLabel={t('supplier_dashboard.modal.edit_resource.title')}
              ariaHideApp={true}
              style={{
                overlay: { backgroundColor: 'rgba(0,0,0,0.3)', zIndex: 9999 },
                content: { maxWidth: 350, maxHeight: 520, overflowY: 'auto', margin: 'auto', borderRadius: 12, padding: 20, zIndex: 10000, color: "#000" }
              }}
            >
              <h2 style={{marginBottom: 24}}>{t('supplier_dashboard.modal.edit_resource.title')}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <label style={{fontWeight: 500, marginBottom: 4}}>{t('supplier_dashboard.modal.fields.name')}:</label>
                <input
                  type="text"
                  placeholder={t('supplier_dashboard.modal.placeholders.resource_name')}
                  value={editResursData.naziv}
                  onChange={e => setEditResursData(r => ({ ...r, naziv: e.target.value }))}
                  style={{ padding: 8, borderRadius: 6, border: '1px solid #ccc', marginBottom: 8, color: '#000000', background: '#fff' }}
                />
                <label style={{fontWeight: 500, marginBottom: 4}}>{t('supplier_dashboard.modal.fields.description')}:</label>
                <textarea
                  placeholder={t('supplier_dashboard.modal.placeholders.resource_description')}
                  value={editResursData.opis}
                  onChange={e => setEditResursData(r => ({ ...r, opis: e.target.value }))}
                  style={{ padding: 8, borderRadius: 6, border: '1px solid #ccc', minHeight: 60, marginBottom: 8, color: '#000000', background: '#fff', resize: 'vertical' }}
                />
                <label style={{fontWeight: 500, marginBottom: 4}}>{t('supplier_dashboard.modal.fields.category')}:</label>
                <select
                  value={editResursData.tip}
                  onChange={e => setEditResursData(r => ({ ...r, tip: e.target.value }))}
                  style={{ 
                    padding: 8, 
                    borderRadius: 6, 
                    border: '1px solid #ccc', 
                    marginBottom: 8,
                    background: '#ffffff',
                    color: '#374151',
                    cursor: 'pointer',
                    outline: 'none'
                  }}
                >
                  <option value="">{t('supplier_dashboard.modal.placeholders.select_category')}</option>
                  {dobavljaciKategorijePrikaz.map(k => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
                {editModalError && <div style={{ color: 'red', fontSize: 14 }}>{editModalError}</div>}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                  <button onClick={() => setEditModalOpen(false)} disabled={savingEdit} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#eee', color: "#000" }} sx={{ border: 'none !important', '&:focus': { border: 'none !important', outline: 'none !important' }, '&:active': { border: 'none !important' }, '&:hover': { border: 'none !important' } }}>{t('common.cancel')}</button>
                  <button onClick={handleUpdateResurs} disabled={savingEdit} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#1976d2', color: '#fff' }} sx={{ border: 'none !important', '&:focus': { border: 'none !important', outline: 'none !important' }, '&:active': { border: 'none !important' }, '&:hover': { border: 'none !important' } }}>{savingEdit ? t('supplier_dashboard.modal.saving') : t('supplier_dashboard.modal.save')}</button>
                </div>
              </div>
            </Modal>
            {toast.show && (
              <div style={{
                position: 'fixed',
                top: 24,
                left: '50%',
                transform: 'translateX(-50%)',
                background: toast.type === 'success' ? '#d1f7d6' : '#f44336',
                color: toast.type === 'success' ? '#226622' : '#fff',
                padding: '12px 32px',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 17,
                zIndex: 20000,
                boxShadow: '0 2px 12px #0002',
                letterSpacing: 0.5,
                transition: 'opacity 0.3s',
                opacity: toast.show ? 1 : 0,
                display: 'flex',
                alignItems: 'center',
                gap: 12
              }}>
                {toast.type === 'success' && <FaCheckCircle style={{ color: '#226622', fontSize: 22, marginRight: 6 }} />}
                {toast.message}
              </div>
            )}

            {/* Delete Confirmation Dialog */}
            <Dialog
              open={deleteDialog.open}
              onClose={handleDeleteDialogClose}
              aria-labelledby="delete-dialog-title"
              aria-describedby="delete-dialog-description"
              PaperProps={{
                style: {
                  borderRadius: 12,
                  padding: '8px'
                }
              }}
            >
              <DialogTitle id="delete-dialog-title" style={{ textAlign: 'center', color: '#d32f2f' }}>
                {t('supplier_dashboard.delete_dialog.title')}
              </DialogTitle>
              <DialogContent>
                <Typography id="delete-dialog-description" style={{ textAlign: 'center', marginBottom: 16 }}>
                  {t('supplier_dashboard.delete_dialog.confirm', { name: deleteDialog.resource?.naziv || deleteDialog.resource?.Naziv })}
                </Typography>
                <Typography variant="body2" style={{ textAlign: 'center', color: '#666', fontSize: '0.9rem' }}>
                  {t('supplier_dashboard.delete_dialog.warning')}
                </Typography>
              </DialogContent>
              <DialogActions style={{ justifyContent: 'center', gap: 12, padding: '16px 24px' }}>
                <Button
                  onClick={handleDeleteDialogClose}
                  variant="outlined"
                  style={{ 
                    border: 'none',
                    color: '#666',
                    textTransform: 'none',
                    borderRadius: 8,
                    padding: '8px 24px'
                  }}
                  sx={{
                    border: 'none !important',
                    '&:focus': { border: 'none !important', outline: 'none !important' },
                    '&:active': { border: 'none !important' },
                    '&:hover': { border: 'none !important' }
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleDeleteConfirm}
                  variant="contained"
                  color="error"
                  style={{ 
                    border: 'none',
                    textTransform: 'none',
                    borderRadius: 8,
                    padding: '8px 24px',
                    backgroundColor: '#d32f2f'
                  }}
                  sx={{
                    border: 'none !important',
                    '&:focus': { border: 'none !important', outline: 'none !important' },
                    '&:active': { border: 'none !important' },
                    '&:hover': { border: 'none !important' }
                  }}
                >
                  {t('supplier_dashboard.delete_dialog.delete')}
                </Button>
              </DialogActions>
            </Dialog>

            {/* Event Cancellation Confirmation Dialog */}
            <Dialog
              open={cancelEventDialog.open}
              onClose={handleCancelEventDialogClose}
              aria-labelledby="cancel-event-dialog-title"
              aria-describedby="cancel-event-dialog-description"
              PaperProps={{
                style: {
                  borderRadius: 12,
                  padding: '8px'
                }
              }}
            >
              <DialogTitle id="cancel-event-dialog-title" style={{ textAlign: 'center', color: '#d32f2f' }}>
                {cancelEventDialog.isDaySpecific ? t('supplier_dashboard.cancel_dialog.day_title') : t('supplier_dashboard.cancel_dialog.event_title')}
              </DialogTitle>
              <DialogContent>
                <Typography id="cancel-event-dialog-description" style={{ textAlign: 'center', marginBottom: 16 }}>
                  {cancelEventDialog.isDaySpecific 
                    ? t('supplier_dashboard.cancel_dialog.day_message', { eventName: cancelEventDialog.event?.Naziv || cancelEventDialog.event?.naziv })
                    : t('supplier_dashboard.cancel_dialog.event_message', { eventName: cancelEventDialog.event?.Naziv || cancelEventDialog.event?.naziv })
                  }
                </Typography>
                <Typography variant="body2" style={{ textAlign: 'center', color: '#666', fontSize: '0.9rem' }}>
                  {t('supplier_dashboard.cancel_dialog.warning')}
                </Typography>
              </DialogContent>
              <DialogActions style={{ justifyContent: 'center', gap: 12, padding: '16px 24px' }}>
                <Button
                  onClick={handleCancelEventDialogClose}
                  variant="outlined"
                  style={{ 
                    border: 'none',
                    color: '#666',
                    textTransform: 'none',
                    borderRadius: 8,
                    padding: '8px 24px'
                  }}
                  sx={{
                    border: 'none !important',
                    '&:focus': { border: 'none !important', outline: 'none !important' },
                    '&:active': { border: 'none !important' },
                    '&:hover': { border: 'none !important' },
                    '&.MuiButton-outlined': { border: 'none !important' }
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleCancelEventConfirm}
                  variant="contained"
                  color="error"
                  style={{ 
                    border: 'none',
                    textTransform: 'none',
                    borderRadius: 8,
                    padding: '8px 24px',
                    backgroundColor: '#d32f2f'
                  }}
                  sx={{
                    border: 'none !important',
                    '&:focus': { border: 'none !important', outline: 'none !important' },
                    '&:active': { border: 'none !important' },
                    '&:hover': { border: 'none !important' },
                    '&.MuiButton-contained': { border: 'none !important' }
                  }}
                >
                  {cancelEventDialog.isDaySpecific ? t('supplier_dashboard.cancel_dialog.confirm_day_button') : t('supplier_dashboard.cancel_dialog.confirm_event_button')}
                </Button>
              </DialogActions>
            </Dialog>
        </div>
    );
}