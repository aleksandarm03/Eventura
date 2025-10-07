import React, { useEffect, useState } from 'react';
import { Typography, Card, CardContent, Avatar, Box, CircularProgress, Button, Chip, Divider } from '@mui/material';
import CallIcon from '@mui/icons-material/Call';
import DeleteIcon from '@mui/icons-material/Delete';
import BusinessIcon from '@mui/icons-material/Business';
import PersonIcon from '@mui/icons-material/Person';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import AddIcon from '@mui/icons-material/Add';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import Snackbar from '@mui/material/Snackbar';
import MuiAlert from '@mui/material/Alert';
import EditIcon from '@mui/icons-material/Edit';
import maleAvatar from '../../../assets/manAvatar.jpg';
import womanAvatar from '../../../assets/womanAvatar.jpg';
import profileAvatar from '../../../assets/profile-avatar.webp';
import { eventService } from '../../../services/eventService';
import EditResourceModal from './EditResourceModal';
import AddResourceModal from './AddResourceModal';
import { useTranslation } from "react-i18next"
import config from '../../../config.js';

import styles from '../styles/SuppliersTab.module.css';

    const API_BASE_URL = config.API_BASE_URL;

// Helper za izvlačenje ID iz ObjectId('...') stringa
const extractId = (val) => {
  if (!val) return '';
  if (typeof val === 'string' && val.startsWith('ObjectId(')) {
    return val.replace(/^ObjectId\(['"]?/, '').replace(/['"]?\)$/, '');
  }
  return val.toString();
};

const SuppliersTab = ({ eventData, suppliers, setSuppliers, loading, error, user, onEventUpdate }) => {
  const { t } = useTranslation()
  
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
      'Osvetljenje': t('supplier-categories.lighting'),
      'Rasveta': t('supplier-categories.lighting')
    };
    return translations[type] || type; // Vrati prevod ili originalni tip ako nema prevoda
  };
  
  const [removeDialog, setRemoveDialog] = useState({ open: false, user: null });
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);
  const [showRemoveSuccess, setShowRemoveSuccess] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // State za aktivne dobavljače
  const [activeSuppliers, setActiveSuppliers] = useState([]);
  const [loadingActiveSuppliers, setLoadingActiveSuppliers] = useState(false);
  const [activeSuppliersError, setActiveSuppliersError] = useState(null);
  const [activeSuppliersSearchTerm, setActiveSuppliersSearchTerm] = useState('');
  const [selectedActiveCategory, setSelectedActiveCategory] = useState('');
  const [resourceRequestModal, setResourceRequestModal] = useState({ open: false, supplier: null });
  const [selectedResources, setSelectedResources] = useState([]);
  const [selectedDays, setSelectedDays] = useState([]);
  const [requestingResource, setRequestingResource] = useState(false);
  const [resourceRequestError, setResourceRequestError] = useState(null);
  const [showRequestSuccess, setShowRequestSuccess] = useState(false);
  const [editResourceModal, setEditResourceModal] = useState({ open: false, resource: null });
  const [addResourceModal, setAddResourceModal] = useState({ open: false, supplier: null });
  const [successMessage, setSuccessMessage] = useState('');
  const [showSnackbar, setShowSnackbar] = useState(false);
  
  // State za kontrolu prikaza resursa
  const [showAllResources, setShowAllResources] = useState({});
  
  // State za modal prikaza resursa
  const [showResourcesModal, setShowResourcesModal] = useState({ open: false, supplier: null });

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
      return imageSrc;
    } else if (userData?.pol) {
      // Ako nema slike, proveri pol
      switch (userData.pol) {
        case 'Muško':
          return maleAvatar;
        case 'Žensko':
          return womanAvatar;
        case 'Nepoznato':
        default:
          return profileAvatar;
      }
    } else {
      // Ako nema ni slike ni pola, koristi default
      return profileAvatar;
    }
  };

  // Funkcija za kontrolu prikaza resursa
  const toggleResourcesView = (supplierId) => {
    setShowAllResources(prev => ({
      ...prev,
      [supplierId]: !prev[supplierId]
    }));
  };

  // Funkcija za otvaranje modala sa resursima
  const handleShowResources = (supplier) => {
    
    // Proveri da li je dobavljač već prijavljen
    const isAlreadyApplied = (() => {
      const resursi = eventData?.resursi || eventData?.Resursi || [];
      return resursi.some(resurs => {
        const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
        const supplierId = extractId(supplier.id);
        return resVlasnikId === supplierId;
      });
    })();
    
    setShowResourcesModal({ open: true, supplier });
  };

  // Funkcija za zatvaranje modala sa resursima
  const handleCloseResourcesModal = () => {
    setShowResourcesModal({ open: false, supplier: null });
  };

  // useEffect za fetch dobavljača je sada u parentu
  useEffect(() => {
    if (typeof window !== 'undefined' && suppliers && suppliers.length > 0) {
      window.suppliersDebug = suppliers;
    }
  }, [suppliers]);

  // Fetch aktivnih dobavljača
  useEffect(() => {
    const fetchActiveSuppliers = async () => {
      if (!eventData?.id) return;
      
      setLoadingActiveSuppliers(true);
      setActiveSuppliersError(null);
      try {
        const data = await eventService.getActiveSuppliersForEvent(eventData.id);
        
        // Backend već učitava resurse u KreiraniResursi polju
        // Samo proveri da li su resursi učitani
        const suppliersWithResources = data.map(supplier => {
          console.log(`Dobavljač ${supplier.id} (${supplier.organizacija?.naziv || supplier.ime}):`, {
            ime: supplier.organizacija?.naziv || `${supplier.ime} ${supplier.prezime}`,
            kreiraniResursi: supplier.kreiraniResursi,
            brojResursa: supplier.kreiraniResursi?.length || 0
          });
          
          return supplier; // Backend već ima resurse
        });
        
        setActiveSuppliers(suppliersWithResources);
        
      } catch (err) {
        setActiveSuppliersError(err.message || t('edit-event.event-suppliers.active-suppliers-error'));
      } finally {
        setLoadingActiveSuppliers(false);
      }
    };

    fetchActiveSuppliers();
  }, [eventData?.id]);

  const handleCall = (phone) => {
    if (!phone) return;
    window.open(`tel:${phone.replace(/\s+/g, '')}`, '_self');
  };

  const handleRemove = (user) => {
    setRemoveDialog({ open: true, user });
    setRemoveError(null);
  };

  const handleRemoveCancel = () => {
    setRemoveDialog({ open: false, user: null });
    setRemoveError(null);
  };

  const handleRemoveConfirm = async () => {
    if (!removeDialog.user) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      // Ukloni resurse dobavljača iz polja Resursi
      const resursi = eventData.resursi || eventData.Resursi || [];
      
      const filteredResursi = resursi.filter(resurs => {
        const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
        const userId = extractId(removeDialog.user.id);
        return resVlasnikId !== userId;
      });
      
      // Ažuriraj event sa novim listom resursa (koristi camelCase)
      const patchBody = { resursi: filteredResursi };
      
      const res = await fetch(`${API_BASE_URL}/Event/${eventData.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody)
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`${t('edit-event.event-suppliers.removing-error')}: ${res.status} ${res.statusText}`);
      }
      
      // Pozovi nove cleanup endpoint-e
      try {
        // Ukloni dobavljača sa dana događaja
        await eventService.removeSupplierFromEventDays(eventData.id, removeDialog.user.id);
        
        // Ukloni događaj sa dobavljača
        await eventService.removeEventFromSupplier(removeDialog.user.id, eventData.id);
      } catch (cleanupError) {
        // Ne prekidaj proces ako cleanup ne uspe, samo loguj grešku
      }
      
      // Ažuriraj lokalno stanje
      setSuppliers((prev) => prev.filter((s) => s.id !== removeDialog.user.id));
      
      // Osveži listu aktivnih dobavljača
      try {
        const updatedActiveSuppliers = await eventService.getActiveSuppliersForEvent(eventData.id);
        setActiveSuppliers(updatedActiveSuppliers);
        
        // Dohvati ažurirane podatke o event-u da ažuriraš suppliers listu
        const updatedEventResponse = await fetch(`${API_BASE_URL}/Event/${eventData.id}`);
        if (updatedEventResponse.ok) {
          const updatedEventData = await updatedEventResponse.json();
          
          // Ažuriraj eventData u parent komponenti
          if (onEventUpdate) {
            onEventUpdate(updatedEventData);
          }
          
          // Dohvati ažurirane podatke o dobavljačima
          const idsSet = new Set();
          
          // Dohvati dobavljače iz polja Resursi
          if (Array.isArray(updatedEventData.resursi)) {
            updatedEventData.resursi.forEach(resurs => {
              if (resurs.vlasnikId || resurs.VlasnikId) {
                idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
              }
            });
          }
          
          // Takođe proveri i polje Resursi (za slučaj da je različito imenovanje)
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
                  const res = await fetch(`${API_BASE_URL}/User/${supplierId}`);
                  if (!res.ok) {
                    return null;
                  }
                  const user = await res.json();
                  return user;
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
        console.error(t('edit-event.event-suppliers.active-suppliers-update-error'), error);
      }
      
      setRemoveDialog({ open: false, user: null });
      setShowRemoveSuccess(true);
    } catch (e) {
      setRemoveError(`${t('edit-event.event-suppliers.removing-error')} ${e.message}`);
    } finally {
      setRemoving(false);
    }
  };

  const handleCopyPhone = async (phone) => {
    if (!phone) return;
    
    try {
      // Prvo pokušaj sa modernim Clipboard API
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(phone);
        setCopiedPhone(phone);
        setTimeout(() => setCopiedPhone(null), 1500);
      } else {
        // Fallback za starije browsere - koristi document.execCommand
        const textArea = document.createElement('textarea');
        textArea.value = phone;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        
        if (successful) {
          setCopiedPhone(phone);
          setTimeout(() => setCopiedPhone(null), 1500);
        } else {
          // Ako ni execCommand ne radi, prikaži poruku korisniku
          alert(`Broj telefona: ${phone}\n\nKopirajte broj ručno.`);
        }
      }
    } catch (error) {
      console.error('Greška pri kopiranju broja telefona:', error);
      // Fallback - prikaži broj telefona korisniku
      alert(`Broj telefona: ${phone}\n\nKopirajte broj ručno.`);
    }
  };

  // Funkcije za aktivne dobavljače
  const handleRequestResource = (supplier) => {
    setResourceRequestModal({ open: true, supplier });
    setSelectedResources([]);
    setResourceRequestError(null);
  };

  const handleResourceRequestCancel = () => {
    setResourceRequestModal({ open: false, supplier: null });
    setSelectedResources([]);
    setResourceRequestError(null);
  };

  const handleEditResource = (resource) => {
    // Prvo proveri da li postoji ažuriran resource u eventData
    let currentResource = resource;
    
    if (eventData?.resursi) {
      const updatedResource = eventData.resursi.find(r => 
        r.id === resource.id || r.Id === resource.id
      );
      if (updatedResource) {
        currentResource = updatedResource;
      }
    }
    
    if (eventData?.Resursi) {
      const updatedResource = eventData.Resursi.find(r => 
        r.id === resource.id || r.Id === resource.id
      );
      if (updatedResource) {
        currentResource = updatedResource;
      }
    }
    
    setEditResourceModal({ open: true, resource: currentResource });
  };

  const handleEditResourceCancel = () => {
    setEditResourceModal({ open: false, resource: null });
  };

  const handleAddResource = (supplier) => {
    setAddResourceModal({ open: true, supplier });
  };

  const handleAddResourceCancel = () => {
    setAddResourceModal({ open: false, supplier: null });
  };

  const showSuccessMessage = (message) => {
    setSuccessMessage(message);
    setShowSnackbar(true);
  };

  const handleAddResourceSuccess = async () => {
    // Osveži podatke o događaju
    try {
      const updatedEventResponse = await fetch(`${API_BASE_URL}/Event/${eventData.id}`);
      if (updatedEventResponse.ok) {
        const updatedEventData = await updatedEventResponse.json();
        
        // Ažuriraj eventData u parent komponenti
        if (onEventUpdate) {
          onEventUpdate(updatedEventData);
        }
        
        // Osveži listu aktivnih dobavljača
        const updatedActiveSuppliers = await eventService.getActiveSuppliersForEvent(eventData.id);
        setActiveSuppliers(updatedActiveSuppliers);
        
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
                const res = await fetch(`${API_BASE_URL}/User/${supplierId}`);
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
      console.error(t('edit-event.event-suppliers.update-error'), error);
    }
  };

  const handleEditResourceSuccess = async () => {
    // Prikaži uspešnu poruku
    showSuccessMessage(t('edit-event.event-suppliers.snackbar-messages.editing.succesful'));
    
    // Osveži podatke o događaju
    try {
      const updatedEventResponse = await fetch(`${API_BASE_URL}/Event/${eventData.id}`);
      if (updatedEventResponse.ok) {
        const updatedEventData = await updatedEventResponse.json();
        
        // Ažuriraj eventData u parent komponenti
        if (onEventUpdate) {
          onEventUpdate(updatedEventData);
        }
        
        // Ažuriraj resource objekat u modal state sa najnovijim podacima
        if (editResourceModal.resource) {
          const updatedResource = updatedEventData.resursi?.find(r => 
            r.id === editResourceModal.resource.id || r.Id === editResourceModal.resource.id
          ) || updatedEventData.Resursi?.find(r => 
            r.id === editResourceModal.resource.id || r.Id === editResourceModal.resource.id
          );
          
          if (updatedResource) {
            setEditResourceModal(prev => ({
              ...prev,
              resource: updatedResource
            }));
          }
        }
        
        // Osveži listu aktivnih dobavljača
        const updatedActiveSuppliers = await eventService.getActiveSuppliersForEvent(eventData.id);
        setActiveSuppliers(updatedActiveSuppliers);
        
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
                const res = await fetch(`${API_BASE_URL}/User/${supplierId}`);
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
      console.error(t('edit-event.event-suppliers.update-error'), error);
    }
  };

  const handleResourceRequestConfirm = async () => {
    if (!resourceRequestModal.supplier || selectedResources.length === 0) return;
    
    setRequestingResource(true);
    setResourceRequestError('');
    
    try {
      // Prvo zatraži resurse od dobavljača
      await eventService.requestResourceFromSupplier(
        eventData.id,
        resourceRequestModal.supplier.id,
        selectedResources
      );
      
      // Zatim primeni svaki resurs na odabrane dane
      for (const resourceId of selectedResources) {
        await eventService.applyResourceToEvent(
          eventData.id,
          resourceId,
          selectedDays
        );
      }
      
      setShowRequestSuccess(true);
      setResourceRequestModal({ open: false, supplier: null });
      setSelectedResources([]);
      setSelectedDays([]);
      
      // Ažuriraj lokalno stanje umesto reload-a
      if (setSuppliers) {
        // Dohvati ažurirane podatke o event-u
        try {
          const updatedEventResponse = await fetch(`${API_BASE_URL}/Event/${eventData.id}`);
          if (updatedEventResponse.ok) {
            const updatedEventData = await updatedEventResponse.json();
            
            // Ažuriraj eventData u parent komponenti
            if (onEventUpdate) {
              onEventUpdate(updatedEventData);
            }
            
            // Osveži listu aktivnih dobavljača
            const updatedActiveSuppliers = await eventService.getActiveSuppliersForEvent(eventData.id);
            setActiveSuppliers(updatedActiveSuppliers);
            
            // Dohvati ažurirane podatke o dobavljačima
            try {
              const idsSet = new Set();
              
              // Dohvati dobavljače iz polja Resursi
              if (Array.isArray(updatedEventData.resursi)) {
                updatedEventData.resursi.forEach(resurs => {
                  if (resurs.vlasnikId || resurs.VlasnikId) {
                    idsSet.add(resurs.vlasnikId || resurs.VlasnikId);
                  }
                });
              }
              
              // Takođe proveri i polje Resursi (za slučaj da je različito imenovanje)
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
                      const res = await fetch(`${API_BASE_URL}/User/${supplierId}`);
                      if (!res.ok) {
                        return null;
                      }
                      const user = await res.json();
                      return user;
                    } catch (e) {
                      return null;
                    }
                  })
                );
                const validSuppliers = results.filter(Boolean);
                setSuppliers(validSuppliers);
              }
            } catch (error) {
              console.error(t('edit-event.event-suppliers.update-suppliers-list-error'), error);
            }
          }
        } catch (error) {
          console.error(t('edit-event.event-suppliers.update-error'), error);
        }
      }
    } catch (error) {
      setResourceRequestError(error.message || t('edit-event.event-suppliers.get-resource-error'));
    } finally {
      setRequestingResource(false);
    }
  };

  const handleResourceSelection = (resourceId) => {
    setSelectedResources(prev => 
      prev.includes(resourceId) 
        ? prev.filter(id => id !== resourceId)
        : [...prev, resourceId]
    );
  };

  const handleDaySelection = (dayIndex) => {
    setSelectedDays(prev => 
      prev.includes(dayIndex) 
        ? prev.filter(index => index !== dayIndex)
        : [...prev, dayIndex]
    );
  };

  if (!eventData) return <div>{t('edit-event.event-suppliers.loading')}</div>;
  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}><CircularProgress /></Box>;
  if (error) return <Typography color="error">{error}</Typography>;

  const dobavljaciKategorije = [
    'Audio',
    'Rasveta',
    'Ketering',
    'Oprema',
    'Foto/Video',
    'Zabava',
    'Obezbeđenje',
    'Smeštaj',
    'Drugo'
  ];

  // Filtrirani dobavljači po kategoriji i search-u
  const filteredSuppliers = suppliers.filter(user => {
    // Proveri da li dobavljač ima resurse u event-u
    const resursi = eventData.resursi || eventData.Resursi || [];
    const hasResourcesInEvent = resursi.some(resurs => {
      const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
      const userId = extractId(user.id);
      return resVlasnikId === userId;
    });
    
    // Ako nema resurse u event-u, ne prikazuj ga
    if (!hasResourcesInEvent) return false;
    
    // Search po imenu, prezimenu ili organizaciji
    const fullName = `${user.ime || ''} ${user.prezime || ''}`.toLowerCase();
    const orgName = (user.organizacija?.naziv || '').toLowerCase();
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      fullName.includes(search) ||
      orgName.includes(search);
    // Filter po kategoriji
    const matchesCategory = selectedCategory
      ? Array.isArray(user.kreiraniResursi) &&
        user.kreiraniResursi.some(res => {
          const value = res.Tip || res.tip;
          return value && value.toLowerCase() === selectedCategory.toLowerCase();
        })
      : true;
    return matchesSearch && matchesCategory;
  });

  // Pronađi listu ID-jeva resursa za trenutni event
  const eventResourceIds = (eventData?.resursi || []).map(id => String(id));

  return (
    <>
      <Snackbar
        open={showRemoveSuccess}
        autoHideDuration={8000}
        onClose={() => setShowRemoveSuccess(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ zIndex: 99999 }}
      >
        <MuiAlert onClose={() => setShowRemoveSuccess(false)} severity="success" elevation={6} variant="filled">
          {t('edit-event.event-suppliers.supplier-removing-succesfull')}
        </MuiAlert>
      </Snackbar>
      <div className={styles.suppliersContainer}>
        {/* HEADER SEKCIJA */}
        <div className={styles.headerSection}>
          <Typography variant="h4" className={styles.headerTitle}>
            {t('edit-event.event-suppliers.header')}
          </Typography>
          <Typography variant="body1" className={styles.headerSubtitle}>
            {t('edit-event.event-suppliers.header-desc')}
          </Typography>
        </div>
        {/* SEARCH I FILTER U ISTOM REDU */}
        <div className={styles.searchFilterContainer}>
          <input
            type="text"
            placeholder={t('edit-event.event-suppliers.search-supplier')}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
          <div className={styles.filterContainer}>
            <label className={styles.filterLabel}>{t('edit-event.event-suppliers.category')}</label>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="">{t('edit-event.event-suppliers.all-categories')}</option>
              {dobavljaciKategorije.map(kat => (
                <option key={kat} value={kat}>{translateResourceType(kat)}</option>
              ))}
            </select>
          </div>
        </div>
        <div className={styles.suppliersContent}>
          {suppliers.length === 0 ? (
            <Typography style={{ textAlign: 'center', color: '#888', marginBottom: '2rem' }}>
              {t('edit-event.event-suppliers.no-suppliers')}
            </Typography>
          ) : (
            <div className={styles.dobavljaciGrid}>
              {filteredSuppliers.length === 0 ? (
                <Typography style={{ gridColumn: '1/-1', textAlign: 'center', color: '#888' }}>{t('edit-event.event-suppliers.no-suppliers-for-category')}.</Typography>
              ) : (
              filteredSuppliers.map((user) => {
                const isFirma = user.organizacija?.naziv && user.organizacija.naziv.trim() !== '' && user.organizacija.naziv.trim() !== '/';
                return (
                  <Card key={user.id} className={styles.supplierCard}>
                    <CardContent className={styles.supplierCardContent}>
                      {/* Left side - Supplier info */}
                      <div className={styles.supplierInfo}>
                        <div className={styles.supplierHeader}>
                          <Avatar className={styles.supplierAvatar} src={determineAvatar(user)}>
                            {!determineAvatar(user)
                              ? (isFirma
                                  ? user.organizacija.naziv[0]
                                  : (user.ime?.[0] || '') + (user.prezime?.[0] || ''))
                              : null}
                          </Avatar>
                          <div className={styles.supplierDetails}>
                            <Typography 
                              variant="h6" 
                              className={styles.supplierName}
                              title={isFirma ? user.organizacija.naziv : `${user.ime} ${user.prezime}`}
                            >
                              {isFirma ? user.organizacija.naziv : `${user.ime} ${user.prezime}`}
                            </Typography>
                            {/* Ukloni debug prikaz tipova resursa ispod imena dobavljača */}
                          </div>
                        </div>
                        <div className={styles.supplierDetailsHorizontal}>
                          <div className={styles.detailItemHorizontal} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <EmailIcon className={styles.detailIcon} style={{ marginRight: 4 }} />
                            <Typography variant="body2" className={styles.detailLabel} style={{ marginRight: 8 }}>Email:</Typography>
                            <Typography 
                              variant="body2" 
                              className={styles.detailValue} 
                              title={user.email}
                            >
                              {user.email}
                            </Typography>
                          </div>
                                                     <div className={styles.detailItemHorizontal}>
                             <PhoneIcon className={styles.detailIcon} />
                             <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', minWidth: 0 }}>
                               <Typography variant="body2" className={styles.detailLabel} style={{ marginRight: 4 }}>{t('edit-event.event-suppliers.supplier-phone')}:</Typography>
                               <Typography 
                                 variant="body2" 
                                 className={styles.detailValue + ' ' + styles.phoneNumberClickable} 
                                 style={{ marginRight: 4, cursor: 'pointer' }}
                                 onClick={() => handleCall(user.telefon)}
                                 title={t('edit-event.event-suppliers.click-to-call')}
                               >
                                 {user.telefon}
                               </Typography>
                               {user.telefon && (
                                 <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 'fit-content' }}>
                                   <ContentCopyIcon
                                     style={{ cursor: 'pointer', color: copiedPhone === user.telefon ? '#4CAF50' : '#888', transition: 'color 0.2s' }}
                                     fontSize="small"
                                     titleAccess={copiedPhone === user.telefon ? t('edit-event.event-suppliers.phone-copied') : t('edit-event.event-suppliers.phone-copy')}
                                     onClick={() => handleCopyPhone(user.telefon)}
                                   />

                                 </div>
                               )}
                             </div>
                           </div>
                        </div>
                      </div>
                      {/* Right side - Actions and price */}
                      <div className={styles.supplierActions}>
                        <div className={styles.priceSection}>
                          {(() => {
                            const resursi = eventData.resursi || eventData.Resursi || [];
                            
                            const filtrirani = resursi.filter(res => {
                              const resVlasnikId = extractId(res.VlasnikId || res.vlasnikId);
                              const userId = extractId(user.id) || extractId(user._id);
                              return resVlasnikId === userId;
                            });
                            
                            return filtrirani.length > 0 ? (
                              <div style={{ textAlign: 'center' }}>
                                        <Button
                                  variant="outlined"
                                          size="small"
                                  onClick={() => handleShowResources(user)}
                                  className={styles.showResourcesButton}
                                >
                                  {t('edit-event.event-suppliers.show-resources')} ({filtrirani.length})
                                        </Button>
                                      </div>
                            ) : (
                              <Typography variant="body2" className={styles.priceValue}>{t('edit-event.event-suppliers.no-resources')}</Typography>
                            );
                          })()}
                        </div>
                        <Divider className={styles.actionDivider} />
                        <div className={styles.actionButtons}>
                          <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<AddIcon />}
                            onClick={() => handleAddResource(user)}
                            disabled={isEventFinished()}
                            className={styles.addResourceButton}
                          >
                            {t('edit-event.event-suppliers.add-resource')}
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<DeleteIcon />}
                            className={styles.removeButton}
                            onClick={() => handleRemove(user)}
                            disabled={isEventFinished()}
                          >
                            {t('edit-event.event-suppliers.remove')}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        )}
        </div>
        {removeDialog.open && (
          <Dialog open={removeDialog.open} onClose={handleRemoveCancel} className={styles.deleteDialog}>
            <DialogTitle>{t('edit-event.event-suppliers.snackbar-messages.deleting.header')}</DialogTitle>
            <DialogContent>
              <DialogContentText>
                {t('edit-event.event-suppliers.snackbar-messages.deleting.desc')}{' '}
                <strong>{removeDialog.user && (removeDialog.user.organizacija?.naziv && removeDialog.user.organizacija.naziv.trim() !== '' && removeDialog.user.organizacija.naziv.trim() !== '/' ? removeDialog.user.organizacija.naziv : removeDialog.user.ime + ' ' + removeDialog.user.prezime)}</strong>?
                <br />{t('edit-event.event-suppliers.snackbar-messages.deleting.no-revert')}
              </DialogContentText>
              {removeError && <Typography color="error" sx={{ mt: 1 }}>{removeError}</Typography>}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleRemoveCancel} className={styles.cancelDeleteButton}>{t('edit-event.event-suppliers.snackbar-messages.deleting.cancel')}</Button>
              <Button onClick={handleRemoveConfirm} color="error" variant="contained" className={styles.confirmDeleteButton} disabled={removing}>
                {removing ? t('edit-event.event-suppliers.snackbar-messages.deleting.removing') : t('edit-event.event-suppliers.snackbar-messages.deleting.remove')}
              </Button>
            </DialogActions>
          </Dialog>
        )}

        {/* AKTIVNI DOBAVLJAČI SEKCIJA */}
        {!isEventFinished() && (
          <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '2px solid #e5e7eb' }}>
            <Typography variant="h5" style={{ marginBottom: '1.5rem', fontWeight: '600', color: '#1f2937' }}>
              {t('edit-event.event-suppliers.active-suppliers')}
            </Typography>
            <Typography variant="body2" style={{ marginBottom: '2rem', color: '#6b7280' }}>
              {t('edit-event.event-suppliers.active-suppliers-desc')}
            </Typography>

            {/* SEARCH I FILTER ZA AKTIVNE DOBAVLJAČE */}
            <div className={styles.searchFilterContainer}>
              <input
                type="text"
                placeholder={t('edit-event.event-suppliers.active-suppliers-placeholder')}
                value={activeSuppliersSearchTerm}
                onChange={e => setActiveSuppliersSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
              <div className={styles.filterContainer}>
                <label className={styles.filterLabel}>{t('edit-event.event-suppliers.category')}</label>
                <select
                  value={selectedActiveCategory}
                  onChange={e => setSelectedActiveCategory(e.target.value)}
                  className={styles.filterSelect}
                >
                  <option value="">{t('edit-event.event-suppliers.all-categories')}</option>
                  {dobavljaciKategorije.map(kat => (
                    <option key={kat} value={kat}>{translateResourceType(kat)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.dobavljaciGrid}>
              {loadingActiveSuppliers ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
                  <CircularProgress />
                </Box>
              ) : activeSuppliersError ? (
                <Typography color="error">{activeSuppliersError}</Typography>
              ) : (
                (() => {
                    // Filtriraj aktivne dobavljače - prikaži samo one koji nisu već prijavljeni
                    const filteredActiveSuppliers = activeSuppliers.filter(supplier => {
                      // Proveri da li je dobavljač već prijavljen na događaj
                      const resursi = eventData.resursi || eventData.Resursi || [];
                      const isAlreadyApplied = resursi.some(resurs => {
                        const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
                        const supplierId = extractId(supplier.id);
                        return resVlasnikId === supplierId;
                      });
                      
                      // Ako je već prijavljen, ne prikazuj ga
                      if (isAlreadyApplied) return false;
                      
                      // Search po imenu, prezimenu ili organizaciji
                      const fullName = `${supplier.ime || ''} ${supplier.prezime || ''}`.toLowerCase();
                      const orgName = (supplier.organizacija?.naziv || '').toLowerCase();
                      const search = activeSuppliersSearchTerm.toLowerCase();
                      const matchesSearch =
                        fullName.includes(search) ||
                        orgName.includes(search);
                      
                      // Filter po kategoriji
                      const matchesCategory = selectedActiveCategory
                        ? Array.isArray(supplier.kreiraniResursi) &&
                          supplier.kreiraniResursi.some(res => {
                            const value = res.Tip || res.tip;
                            return value && value.toLowerCase() === selectedActiveCategory.toLowerCase();
                          })
                        : true;
                      
                      return matchesSearch && matchesCategory;
                    });

                    return filteredActiveSuppliers.length === 0 ? (
                      <Typography style={{ gridColumn: '1/-1', textAlign: 'center', color: '#888' }}>
                        {t('edit-event.event-suppliers.no-active-suppliers-for-category')}
                      </Typography>
                    ) : (
                      filteredActiveSuppliers.map((supplier) => {
                        const isFirma = supplier.organizacija?.naziv && supplier.organizacija.naziv.trim() !== '' && supplier.organizacija.naziv.trim() !== '/';
                        
                        // Proveri da li je dobavljač već prijavljen na osnovu polja Resursi
                        const isAlreadyApplied = (() => {
                          const resursi = eventData.resursi || eventData.Resursi || [];
                          return resursi.some(resurs => {
                            const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
                            const supplierId = extractId(supplier.id);
                            return resVlasnikId === supplierId;
                          });
                        })();
                        
                        return (
                        <Card key={supplier.id} className={styles.supplierCard}>
                          <CardContent className={styles.supplierCardContent}>
                              {/* Left side - Supplier info */}
                            <div className={styles.supplierInfo}>
                              <div className={styles.supplierHeader}>
                                <Avatar className={styles.supplierAvatar} src={determineAvatar(supplier)}>
                                    {!determineAvatar(supplier)
                                      ? (isFirma
                                          ? supplier.organizacija.naziv[0]
                                          : (supplier.ime?.[0] || '') + (supplier.prezime?.[0] || ''))
                                      : null}
                                  </Avatar>
                                <div className={styles.supplierDetails}>
                                  <Typography 
                                    variant="h6" 
                                    className={styles.supplierName}
                                    title={isFirma ? supplier.organizacija.naziv : `${supplier.ime} ${supplier.prezime}`}
                                  >
                                      {isFirma ? supplier.organizacija.naziv : `${supplier.ime} ${supplier.prezime}`}
                                    </Typography>
                                    {isAlreadyApplied && (
                                      <Chip 
                                        label={t('edit-event.event-suppliers.already-registered')}
                                        size="small" 
                                        color="success" 
                                        style={{ marginTop: 4 }}
                                      />
                                    )}
                                  </div>
                                </div>
                              <div className={styles.supplierDetailsHorizontal}>
                                <div className={styles.detailItemHorizontal} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <PersonIcon className={styles.detailIcon} style={{ marginRight: 4 }} />
                                  <Typography variant="body2" className={styles.detailLabel} style={{ marginRight: 8 }}>Email:</Typography>
                                  <Typography 
                                    variant="body2" 
                                    className={styles.detailValue} 
                                    title={supplier.email}
                                  >
                                    {supplier.email}
                                  </Typography>
                                  </div>
                                <div className={styles.detailItemHorizontal}>
                                  <PhoneIcon className={styles.detailIcon} />
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <Typography variant="body2" className={styles.detailLabel} style={{ marginRight: 4 }}>{t('edit-event.event-suppliers.supplier-phone')}:</Typography>
                                    <Typography 
                                      variant="body2" 
                                      className={styles.detailValue + ' ' + styles.phoneNumberClickable} 
                                      style={{ marginRight: 4, cursor: 'pointer' }}
                                      onClick={() => handleCall(supplier.telefon)}
                                      title={t('edit-event.event-suppliers.click-to-call')}
                                    >
                                      {supplier.telefon}
                                    </Typography>
                                      {supplier.telefon && (
                                        <ContentCopyIcon
                                          style={{ cursor: 'pointer', color: copiedPhone === supplier.telefon ? '#4CAF50' : '#888', transition: 'color 0.2s', marginRight: 2 }}
                                          fontSize="small"
                                          titleAccess={copiedPhone === supplier.telefon ? t('edit-event.event-suppliers.phone-copied') : t('edit-event.event-suppliers.phone-copy')}
                                          onClick={() => handleCopyPhone(supplier.telefon)}
                                        />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              {/* Right side - Actions */}
                            <div className={styles.supplierActions}>
                              <div className={styles.priceSection}>
                                  {supplier.kreiraniResursi && supplier.kreiraniResursi.length > 0 ? (
                                  <div style={{ textAlign: 'center' }}>
                                    <Button
                                      variant="outlined"
                                      size="small"
                                      onClick={() => handleShowResources(supplier)}
                                      className={styles.showResourcesButton}
                                    >
                                      {t('edit-event.event-suppliers.show-resources')} ({supplier.kreiraniResursi.length})
                                    </Button>
                                  </div>
                                ) : (
                                  <Typography variant="body2" className={styles.priceValue}>{t('edit-event.event-suppliers.no-resources')}</Typography>
                                  )}
                                </div>
                              <Divider className={styles.actionDivider} />
                              <div className={styles.actionButtons}>
                                  <Button
                                    variant="outlined"
                                    color="primary"
                                    onClick={() => handleRequestResource(supplier)}
                                    disabled={isAlreadyApplied}
                                  className={styles.requestResourceButton}
                                  >
                                    {t('edit-event.event-suppliers.request-resource')}
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })
                    );
                })()
              )}
            </div>
          </div>
        )}

        {/* RESOURCE REQUEST MODAL */}
        {resourceRequestModal.open && (
          <Dialog open={resourceRequestModal.open} onClose={handleResourceRequestCancel} maxWidth="md" fullWidth>
            <DialogTitle>
            {t('edit-event.event-suppliers.request-resource-modal.request-from')} {resourceRequestModal.supplier?.organizacija?.naziv || `${resourceRequestModal.supplier?.ime} ${resourceRequestModal.supplier?.prezime}`}
            </DialogTitle>
            <DialogContent>
              <DialogContentText style={{ marginBottom: '1rem' }}>
              {t('edit-event.event-suppliers.request-resource-modal.select-resources')}:
              </DialogContentText>
              
              {resourceRequestModal.supplier?.kreiraniResursi && resourceRequestModal.supplier.kreiraniResursi.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {resourceRequestModal.supplier.kreiraniResursi.map(resource => (
                    <div
                      key={resource.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '12px',
                        border: selectedResources.includes(resource.id) ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        backgroundColor: selectedResources.includes(resource.id) ? '#eff6ff' : '#fff',
                        transition: 'all 0.2s'
                      }}
                      onClick={() => handleResourceSelection(resource.id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedResources.includes(resource.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleResourceSelection(resource.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        style={{ marginRight: '12px' }}
                      />
                      <div style={{ flex: 1 }}>
                        <Typography variant="subtitle1" style={{ fontWeight: '600' }}>
                          {resource.naziv || resource.Naziv}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {translateResourceType(resource.tip || resource.Tip)} • {resource.opis || resource.Opis}
                        </Typography>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Typography color="textSecondary">{t('edit-event.event-suppliers.request-resource-modal.no-available-resources')}.</Typography>
              )}
              
              {/* Odabir dana */}
              {eventData.dani && eventData.dani.length > 0 && (
                <div style={{ marginTop: '2rem' }}>
                  <DialogContentText style={{ marginBottom: '1rem' }}>
                  {t('edit-event.event-suppliers.request-resource-modal.select-days')}:
                  </DialogContentText>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {eventData.dani.map((dan, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '12px',
                          border: selectedDays.includes(index) ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          backgroundColor: selectedDays.includes(index) ? '#eff6ff' : '#fff',
                          transition: 'all 0.2s'
                        }}
                        onClick={() => handleDaySelection(index)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDays.includes(index)}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleDaySelection(index);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          style={{ marginRight: '12px' }}
                        />
                        <div style={{ flex: 1 }}>
                          <Typography variant="subtitle1" style={{ fontWeight: '600' }}>
                          {t('edit-event.event-suppliers.request-resource-modal.day')} {index + 1}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {new Date(dan.datum).toLocaleDateString('sr-RS')} • {dan.naziv || t('edit-event.event-suppliers.request-resource-modal.no-day-name')}
                          </Typography>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {resourceRequestError && (
                <Typography color="error" style={{ marginTop: '1rem' }}>
                  {resourceRequestError}
                </Typography>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleResourceRequestCancel}>{t('edit-event.event-suppliers.request-resource-modal.cancel')}</Button>
              <Button 
                onClick={handleResourceRequestConfirm} 
                variant="contained" 
                disabled={requestingResource || selectedResources.length === 0 || selectedDays.length === 0}
              >
                {requestingResource ? t('edit-event.event-suppliers.request-resource-modal.sending-request') : t('edit-event.event-suppliers.request-resource-modal.send-request')}
              </Button>
            </DialogActions>
          </Dialog>
        )}

        {/* SUCCESS SNACKBAR */}
        <Snackbar
          open={showRequestSuccess}
          autoHideDuration={6000}
          onClose={() => setShowRequestSuccess(false)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <MuiAlert onClose={() => setShowRequestSuccess(false)} severity="success" elevation={6} variant="filled">
            {t('edit-event.event-suppliers.request-resource-modal.snackbar.succesful-send')}
          </MuiAlert>
        </Snackbar>

        {/* Edit Resource Modal */}
        <EditResourceModal
          open={editResourceModal.open}
          onClose={handleEditResourceCancel}
          eventData={eventData}
          supplier={suppliers.find(s => s.id === (editResourceModal.resource?.vlasnikId || editResourceModal.resource?.VlasnikId))}
          resource={editResourceModal.resource}
          onSuccess={handleEditResourceSuccess}
          isEventFinished={isEventFinished}
        />

        {/* Add Resource Modal */}
        <AddResourceModal
          open={addResourceModal.open}
          onClose={handleAddResourceCancel}
          eventData={eventData}
          supplier={addResourceModal.supplier}
          onSuccess={handleAddResourceSuccess}
        />

        {/* Modal za prikaz resursa */}
        {showResourcesModal.open && (
          <Dialog open={showResourcesModal.open} onClose={handleCloseResourcesModal} maxWidth="md" fullWidth>
            <DialogTitle>
              {t('edit-event.event-suppliers.suppliers-resources')}: {showResourcesModal.supplier?.organizacija?.naziv || `${showResourcesModal.supplier?.ime} ${showResourcesModal.supplier?.prezime}`}
            </DialogTitle>
            <DialogContent>
              {(() => {
                
                // Proveri da li je dobavljač već prijavljen na događaj
                const isAlreadyApplied = (() => {
                  const resursi = eventData?.resursi || eventData?.Resursi || [];
                  return resursi.some(resurs => {
                    const resVlasnikId = extractId(resurs.vlasnikId || resurs.VlasnikId);
                    const supplierId = extractId(showResourcesModal.supplier?.id);
                    return resVlasnikId === supplierId;
                  });
                })();

                // Za postojeće dobavljače (prijavljene) - prikaži resurse iz event-a
                if (isAlreadyApplied && eventData?.resursi) {
                  const resursi = eventData.resursi || eventData.Resursi || [];
                  const filtrirani = resursi.filter(res => {
                    const resVlasnikId = extractId(res.VlasnikId || res.vlasnikId);
                    const supplierId = extractId(showResourcesModal.supplier.id);
                    return resVlasnikId === supplierId;
                  });

                  return filtrirani.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {filtrirani.map(res => (
                        <div
                          key={res._id || res.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '16px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            backgroundColor: '#fff'
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <Typography variant="subtitle1" style={{ fontWeight: '600', marginBottom: '4px' }}>
                              {res.Naziv || res.naziv}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              {translateResourceType(res.Tip || res.tip)} • {res.Opis || res.opis}
                            </Typography>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {res.Rezervacija?.ZaRezervaciju && (
                              <Chip 
                                label={`${res.Rezervacija.Cena} RSD`}
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ fontSize: '0.7rem', height: '20px' }}
                              />
                            )}
                            <Button
                              size="small"
                              startIcon={<EditIcon />}
                              onClick={() => {
                                handleEditResource(res);
                                handleCloseResourcesModal();
                              }}
                              sx={{ 
                                minWidth: 'auto', 
                                padding: '4px 8px',
                                fontSize: '0.75rem'
                              }}
                            >
                              {t('edit-event.event-suppliers.edit-button')}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Typography color="textSecondary">{t('edit-event.event-suppliers.no-resources-for-this-supplier')}</Typography>
                  );
                }
                
                // Za aktivne dobavljače (neprijavljene) - prikaži kreirane resurse
                if (!isAlreadyApplied && showResourcesModal.supplier?.kreiraniResursi) {
                  
                  return showResourcesModal.supplier.kreiraniResursi.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {showResourcesModal.supplier.kreiraniResursi.map(resource => (
                        <div
                          key={resource.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '16px',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            backgroundColor: '#fff'
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <Typography variant="subtitle1" style={{ fontWeight: '600', marginBottom: '4px' }}>
                              {resource.naziv || resource.Naziv}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              {translateResourceType(resource.tip || resource.Tip)} • {resource.opis || resource.Opis}
                            </Typography>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Chip 
                              label={t('edit-event.event-suppliers.available')}
                              size="small"
                              color="primary"
                              variant="outlined"
                              sx={{ fontSize: '0.7rem', height: '20px' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Typography color="textSecondary">{t('edit-event.event-suppliers.no-created-resources')}</Typography>
                  );
                }

                return <Typography color="textSecondary">{t('edit-event.event-suppliers.no-available-resources')}</Typography>;
              })()}
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseResourcesModal}>
                {t('edit-event.event-suppliers.close')}
              </Button>
            </DialogActions>
          </Dialog>
        )}

        {/* Success Snackbar */}
        <Snackbar
          open={showSnackbar}
          autoHideDuration={3000}
          onClose={() => setShowSnackbar(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        >
          <MuiAlert 
            onClose={() => setShowSnackbar(false)} 
            severity="success" 
            elevation={6} 
            variant="filled"
            sx={{ width: '100%' }}
          >
            {successMessage}
          </MuiAlert>
        </Snackbar>
      </div>
      {/* Animacije za fade-in i slide-in */}
      {typeof document !== 'undefined' && !document.getElementById('resource-list-animations') && (
        <style id="resource-list-animations">
          {`
            @keyframes fadeSlideIn {
              from { opacity: 0; transform: translateY(24px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes fadeSlideInItem {
              from { opacity: 0; transform: translateY(16px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}
        </style>
      )}
    </>
  );
};

export default SuppliersTab; 