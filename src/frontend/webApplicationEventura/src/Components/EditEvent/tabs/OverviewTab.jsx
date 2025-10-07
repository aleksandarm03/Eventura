import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Typography, 
  Grid, 
  Chip, 
  LinearProgress, 
  Avatar,
  Modal,
  Box,
  IconButton,
  Button
} from '@mui/material';
import { 
  FaUsers as PeopleIcon,
  FaTicketAlt as TicketIcon,
  FaEye as VisibilityIcon,
  FaTimes as CloseIcon,
  FaChevronLeft as ChevronLeftIcon,
  FaChevronRight as ChevronRightIcon,
  FaEdit as EditIcon
} from 'react-icons/fa';
import { eventService } from '../../../services/eventService';
import { useTranslation } from "react-i18next"
import EventLocationMap from '../EventLocationMap';
const ImageManager = React.lazy(() => import('../ImageManager'));
import styles from '../styles/OverviewTab.module.css';
import config from '../../../config';

export default function OverviewTab({ eventData }) {
  const navigate = useNavigate();
  const { t } = useTranslation()
  
  // Konstante za slike
  const MAX_IMAGE_WIDTH = 400;
  const MAX_IMAGE_HEIGHT = 300;
  const [scaledImages, setScaledImages] = useState([]);
  const [originalImages, setOriginalImages] = useState([]); // Za modal prikaz
  const [loadingImages, setLoadingImages] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showOriginalInModal, setShowOriginalInModal] = useState(false); // Toggle za original/skalirane slike u modalu
  const [loadingOriginalImages, setLoadingOriginalImages] = useState(false);
  const [ticketsData, setTicketsData] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [updatedEventData, setUpdatedEventData] = useState(eventData);
  const [imageManagerModalOpen, setImageManagerModalOpen] = useState(false); // State za otvaranje/zatvaranje ImageManager modala
  const [showAllSuppliers, setShowAllSuppliers] = useState(false); // State za prikaz svih kategorija dobavljača
  const [showAllTickets, setShowAllTickets] = useState(false); // State za prikaz svih tipova ulaznica

  // Funkcija za konverziju kategorija iz baze u prikazne nazive
  const getCategoryDisplayName = (categoryFromDB) => {
    const categoryMap = {
      'Koncert': t('edit-event.overview.event-details.event-categories.categories.concert'),
      'Festival': t('edit-event.overview.event-details.event-categories.categories.festival'),
      'Sportski događaj': t('edit-event.overview.event-details.event-categories.categories.sports'),
      'Edukativni događaj': t('edit-event.overview.event-details.event-categories.categories.educational'),
      'Poslovni događaj': t('edit-event.overview.event-details.event-categories.categories.job'),
      'Izložba i umetnički performans': t('edit-event.overview.event-details.event-categories.categories.exhibition-or-artistic'),
      'Gejming i e-sport događaj': t('edit-event.overview.event-details.event-categories.categories.gaming'),
      'Ostalo': t('edit-event.overview.event-details.event-categories.categories.other')
    };
    
    return categoryMap[categoryFromDB] || categoryFromDB;
  };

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

  // Funkcija za ažuriranje slika
  const handleImagesUpdate = (updatedImages) => {
    const newEventData = {
      ...updatedEventData,
      slike: updatedImages
    };
    setUpdatedEventData(newEventData);
    
    // Ažuriraj scaledImages sa novim slikama
    if (updatedImages.length > 0) {
      const newScaledImages = updatedImages.map(img => `data:image/jpeg;base64,${img.base64}`);
      setScaledImages(newScaledImages);
    } else {
      setScaledImages([]);
    }
  };

  // Ažuriraj updatedEventData kada se promeni eventData
  useEffect(() => {
    // Mapiraj backend format na frontend format
    if (eventData?.slike) {
      const mappedEventData = {
        ...eventData,
        slike: eventData.slike.map(img => ({
          base64: img.Base64 || img.base64, // Podržava oba formata
          banner: img.Banner !== undefined ? img.Banner : img.banner // Podržava oba formata
        }))
      };
      setUpdatedEventData(mappedEventData);
    } else {
      setUpdatedEventData(eventData);
    }
  }, [eventData]);

  // Lazy loading za originalne slike
  const fetchOriginalImages = async () => {
    if (!updatedEventData?.id || !updatedEventData.slike || updatedEventData.slike.length === 0) {
      setOriginalImages([]);
      return;
    }
    try {
      const token = localStorage.getItem('authToken');
      const promises = updatedEventData.slike.map((_, idx) =>
        fetch(`${config.API_BASE_URL}/image/original-by-id?entityType=event&entityId=${updatedEventData.id}&index=${idx}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        })
          .then(res => res.ok ? res.json() : null)
          .then(data => data && data.base64 ? `data:image/jpeg;base64,${data.base64}` : null)
      );
      const results = await Promise.all(promises);
      const validResults = results.filter(Boolean);
      
      // Sortiraj slike tako da banner bude prva
      const sortedResults = sortImagesWithBannerFirst(validResults, updatedEventData.slike);
      setOriginalImages(sortedResults);
    } catch (err) {
      setOriginalImages([]);
    }
  };

  // Funkcija za sortiranje slika - banner ide prva
  const sortImagesWithBannerFirst = (images, originalSlike) => {
    
    if (!originalSlike || originalSlike.length === 0) return images;
    
    // Pronađi index banner slike
    const bannerIndex = originalSlike.findIndex(image => image.banner === true);
    
    if (bannerIndex === -1 || bannerIndex >= images.length) {
      return images;
    }
    
    // Premesti banner sliku na prvo mesto
    const bannerImage = images[bannerIndex];
    const otherImages = images.filter((_, index) => index !== bannerIndex);
    
    const sortedImages = [bannerImage, ...otherImages];
    
    return sortedImages;
  };

  // Dohvatanje skaliranih slika
  useEffect(() => {
    const fetchScaledImages = async () => {
      if (!updatedEventData?.id || !updatedEventData.slike || updatedEventData.slike.length === 0) {
        setScaledImages([]);
        setOriginalImages([]);
        return;
      }
      setLoadingImages(true);
      try {
        const token = localStorage.getItem('authToken');
        
        const promises = updatedEventData.slike.map((_, idx) => {
          const url = `${config.API_BASE_URL}/image/scale-by-id?entityType=event&entityId=${updatedEventData.id}&maxWidth=${MAX_IMAGE_WIDTH}&maxHeight=${MAX_IMAGE_HEIGHT}&index=${idx}`;
          return fetch(url, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
          })
            .then(res => res.ok ? res.json() : null)
            .then(data => data && data.base64 ? `data:image/jpeg;base64,${data.base64}` : null);
        });
        const results = await Promise.all(promises);
        const validResults = results.filter(Boolean);
        
        // Sortiraj slike tako da banner bude prva
        const sortedResults = sortImagesWithBannerFirst(validResults, updatedEventData.slike);
        
        setScaledImages(sortedResults);
      } catch (err) {
        console.error('Error fetching scaled images:', err);
        setScaledImages([]);
      } finally {
        setLoadingImages(false);
      }
    };

    fetchScaledImages();
  }, [updatedEventData?.id, updatedEventData?.slike]);

  // Dohvatanje podataka o kartama
  useEffect(() => {
    const fetchTicketsData = async () => {
      if (!updatedEventData?.id) return;
      
      try {
        setLoadingTickets(true);
        const tickets = await eventService.getTicketsByEventId(updatedEventData.id);
        setTicketsData(tickets);
      } catch (error) {
        // Ako nema karata, to je u redu - postavi prazan niz
        setTicketsData([]);
      } finally {
        setLoadingTickets(false);
      }
    };

    fetchTicketsData();
  }, [updatedEventData?.id]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!selectedImage) return;
      
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          handlePreviousImage();
          break;
        case 'ArrowRight':
          event.preventDefault();
          handleNextImage();
          break;
        case 'Escape':
          event.preventDefault();
          handleCloseModal();
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, currentImageIndex, updatedEventData?.slike]);

  const calculateProgress = () => {
    if (!updatedEventData || !updatedEventData.tipoviUlaznica || updatedEventData.tipoviUlaznica.length === 0) {
      return 0;
    }
    
    let totalSold = 0;
    let totalCapacity = 0;
    
    updatedEventData.tipoviUlaznica.forEach(tip => {
      // BUNDLE karte
      if (tip.bundleKarta) {
        totalSold += tip.bundleKarta.brKupljenihKarata || 0;
        totalCapacity += tip.bundleKarta.kolicina || 0;
      }
      
      // Dnevne karte
      if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        tip.dnevneKarte.forEach(dk => {
          totalSold += dk.brKupljenihKarata || 0;
          totalCapacity += dk.kolicina || 0;
        });
      }
    });
    
    return totalCapacity > 0 ? (totalSold / totalCapacity) * 100 : 0;
  };

  // Funkcija za konvertovanje enum broja u string
  const getTicketTypeString = (ticketType) => {
    switch (ticketType) {
      case 0: return 'BESPLATNA';
      case 1: return 'REGULAR';
      case 2: return 'VIP';
      default: return 'UNKNOWN';
    }
  };

  // Funkcija za računanje prodaje za svaki tip karte
  const calculateTicketSales = useCallback(() => {
    if (!updatedEventData || !updatedEventData.tipoviUlaznica) return [];
    
    return updatedEventData.tipoviUlaznica.map(tip => {
      // Računamo ukupne statistike za tip
      let ukupnaKolicina = 0;
      let ukupnoKupljeno = 0;
      let cena = 0;
      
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
      
      return {
        tip: tip.tip,
        cena: cena,
        kolicina: ukupnaKolicina,
        prodato: ukupnoKupljeno,
        brKupljenihKarata: ukupnoKupljeno,
        progress: ukupnaKolicina > 0 ? (ukupnoKupljeno / ukupnaKolicina) * 100 : 0,
        bundle: tip.bundleKarta,
        daily: tip.dnevneKarte || []
      };
    });
  }, [updatedEventData]);

  // Otvaranje modala za prikaz slike
  const handleImageClick = (imageUrl, index) => {
    setSelectedImage(imageUrl);
    setCurrentImageIndex(index);
    setShowOriginalInModal(false); // Resetuj na skalirane slike
    setOriginalImages([]); // Resetuj originalne slike
    setLoadingOriginalImages(false);
  };

  // Zatvaranje modala
  const handleCloseModal = () => {
    setSelectedImage(null);
    setCurrentImageIndex(0);
    setShowOriginalInModal(false);
    setOriginalImages([]); // Resetuj originalne slike
    setLoadingOriginalImages(false);
  };

  // Navigacija na sledeću sliku
  const handleNextImage = () => {
    const images = showOriginalInModal ? originalImages : scaledImages;
    if (!images || images.length === 0) return;
    const nextIndex = (currentImageIndex + 1) % images.length;
    setCurrentImageIndex(nextIndex);
    setSelectedImage(images[nextIndex]);
  };

  // Navigacija na prethodnu sliku
  const handlePreviousImage = () => {
    const images = showOriginalInModal ? originalImages : scaledImages;
    if (!images || images.length === 0) return;
    const prevIndex = currentImageIndex === 0 ? images.length - 1 : currentImageIndex - 1;
    setCurrentImageIndex(prevIndex);
    setSelectedImage(images[prevIndex]);
  };

  // Inline navigacija (bez otvaranja modala)
  const handleNextImageInline = () => {
    if (!scaledImages || scaledImages.length === 0) return;
    const nextIndex = (currentImageIndex + 1) % scaledImages.length;
    setCurrentImageIndex(nextIndex);
  };

  const handlePreviousImageInline = () => {
    if (!scaledImages || scaledImages.length === 0) return;
    const prevIndex = currentImageIndex === 0 ? scaledImages.length - 1 : currentImageIndex - 1;
    setCurrentImageIndex(prevIndex);
  };

  // Toggle između originalnih i skaliranih slika u modalu
  const handleToggleImageQuality = async () => {
    const newShowOriginal = !showOriginalInModal;
    
    if (newShowOriginal && originalImages.length === 0) {
      // Učitaj originalne slike tek kad korisnik klikne dugme
      setLoadingOriginalImages(true);
      try {
        await fetchOriginalImages();
        // Sačekaj da se state ažurira
        await new Promise(resolve => setTimeout(resolve, 100));
      } finally {
        setLoadingOriginalImages(false);
      }
    }
    
    // Ažuriraj state PRVO
    setShowOriginalInModal(newShowOriginal);
    
    // Zatim odaberi slike - koristi originalImages ako su učitane
    const images = newShowOriginal ? (originalImages.length > 0 ? originalImages : scaledImages) : scaledImages;
    
    if (images && images.length > currentImageIndex) {
      setSelectedImage(images[currentImageIndex]);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'active': '#4caf50',
      'inactive': '#f44336',
      'draft': '#ff9800'
    };
    return colors[status] || '#757575';
  };

  // Funkcija za proveru da li je događaj besplatan (nema ulaznica)
  const isFreeEvent = () => {
    return !updatedEventData.tipoviUlaznica || updatedEventData.tipoviUlaznica.length === 0;
  };

  // Funkcija za proveru da li je događaj završen
  const isEventFinished = () => {
    // PRVO proveri da li je događaj draft - ako jeste, nikad nije završen
    if (!updatedEventData?.objavljeno) {
      return false; // Draft događaji nikad nisu završeni
    }
    
    // Tek onda proveri datum završetka za objavljene događaje
    if (!updatedEventData?.datumDo) return false;
    
    const endDate = new Date(updatedEventData.datumDo);
    const today = new Date();
    
    // Resetuj vreme na 00:00:00 za tačno poređenje datuma
    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);
    
    return endDate < today;
  };

  const handleEditMap = () => {
    navigate(`/editMap/${updatedEventData.id}`);
  };

  if (!updatedEventData) {
    return <div>{t('edit-event.overview.loading')}</div>;
  }

  return (
    <div className={styles.overviewTab}>
      {/* Glavni sadržaj sa slikama i mapom */}
      <div className={styles.editEventMainContent}>
        {/* Opis događaja sa slikama */}
        <div className={styles.contentBlock}>
          <div className={styles.blockHeader}>
            <Typography variant="h5" className={styles.blockTitle}>
              {t('edit-event.overview.event-about')}
            </Typography>
          </div>
          <div className={styles.blockContent}>
            <div className={styles.eventDescriptionSection}>
              <Typography 
                variant="body1" 
                className={styles.eventDescription}
                sx={{ 
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  hyphens: 'auto',
                  maxWidth: '100%'
                }}
              >
                {updatedEventData.opis}
              </Typography>
            </div>

            {/* Slike događaja */}
            <div className={styles.eventImagesSection}>
              <div className={styles.sectionHeaderOverviewTab}>
                <Typography variant="h6" className={styles.sectionSubtitle}>
                  {t('edit-event.overview.event-pictures.header')}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => setImageManagerModalOpen(true)}
                  disabled={isEventFinished()}
                  sx={{
                    color: '#4f46e5',
                    borderColor: '#4f46e5',
                    '&:hover': {
                      borderColor: '#3730a3',
                      backgroundColor: 'rgba(79, 70, 229, 0.04)'
                    },
                    '&:disabled': {
                      color: '#9ca3af',
                      borderColor: '#d1d5db',
                      cursor: 'not-allowed'
                    }
                  }}
                >
                  {t('edit-event.overview.event-pictures.edit-picture-modal.edit-button')}
                </Button>
              </div>
              
              {/* Prikaz slika za pregled */}
              {loadingImages ? (
                <LinearProgress />
              ) : scaledImages && scaledImages.length > 0 ? (
                <div className={styles.mainImageContainer} style={{ position: 'relative' }}>
                  {/* Leva strelica */}
                  {scaledImages.length > 1 && (
                    <IconButton
                      onClick={handlePreviousImageInline}
                      style={{
                        position: 'absolute',
                        left: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'rgba(0,0,0,0.5)',
                        color: '#fff',
                        zIndex: 2
                      }}
                      aria-label="previous-inline"
                    >
                      <ChevronLeftIcon />
                    </IconButton>
                  )}

              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img
                  src={scaledImages[currentImageIndex]}
                  alt={`Baner slika događaja ${currentImageIndex + 1}`}
                  className={styles.mainEventImage}
                  onClick={() => handleImageClick(scaledImages[currentImageIndex], currentImageIndex)}
                />

                {currentImageIndex === 0 && scaledImages.length > 0 && (
                  <Chip
                    label="Banner"
                    color="primary"
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      bgcolor: '#4caf50',
                      color: '#fff'
                    }}
                  />
                )}
              </div>
                
                  {/* Desna strelica */}
                  {scaledImages.length > 1 && (
                    <IconButton
                      onClick={handleNextImageInline}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'rgba(0,0,0,0.5)',
                        color: '#fff',
                        zIndex: 2
                      }}
                      aria-label="next-inline"
                    >
                      <ChevronRightIcon />
                    </IconButton>
                  )}

                  {updatedEventData.slike.length > 1 && (
                    <div className={styles.imageCounter}>
                      <Typography variant="caption" color="white">
                        {currentImageIndex + 1} / {scaledImages.length}
                      </Typography>
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.noImagesPlaceholder}>
                  <div className={styles.placeholderIcon}>
                    <VisibilityIcon />
                  </div>
                  <Typography variant="body2" color="text.secondary" align="center">
                    {t('edit-event.overview.event-pictures.no-pictures')}
                  </Typography>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Lokacija događaja - sada je u istom container-u kao slike */}
        {updatedEventData.lokacije && updatedEventData.lokacije.length > 0 && 
         (updatedEventData.lokacije[0].Markeri || updatedEventData.lokacije[0].markeri) && 
         (updatedEventData.lokacije[0].Markeri?.length > 0 || updatedEventData.lokacije[0].markeri?.length > 0) && (
          <div className={styles.contentBlock}>
            <div className={styles.blockHeader}>
              <Typography variant="h5" className={styles.blockTitle}>
                {t('edit-event.overview.event-location.header')}
              </Typography>
              <div className={styles.blockActions}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={handleEditMap}
                  disabled={isEventFinished()}
                  sx={{
                    color: '#4f46e5',
                    borderColor: '#4f46e5',
                    '&:hover': {
                      borderColor: '#3730a3',
                      backgroundColor: 'rgba(79, 70, 229, 0.04)'
                    },
                    '&:disabled': {
                      color: '#9ca3af',
                      borderColor: '#d1d5db',
                      cursor: 'not-allowed'
                    }
                  }}
                >
                  {t('edit-event.overview.event-location.edit-map')}
                </Button>
              </div>
            </div>
            <div className={styles.mapContainer}>
              <EventLocationMap 
                locationData={updatedEventData.lokacije[0]} 
                height="400px"
                showTitle={false}
              />
            </div>
          </div>
        )}
      </div>

      {/* Sidebar sa detaljima - sada je desno od glavnog sadržaja */}
      <div className={styles.editEventSidebar}>
        {/* Detalji događaja */}
        <div className={styles.editEventSidebarBlock}>
          <div className={styles.blockHeader}>
            <Typography variant="h6" className={styles.blockTitle}>
              {t('edit-event.overview.event-details.main-header')}
            </Typography>
          </div>
          <div className={styles.blockContent}>
            <div className={styles.detailsGrid}>
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>
                <svg className={styles.sidebarCardIcon} fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                </svg>
                  <Typography variant="body2" fontWeight="600">{t('edit-event.overview.event-details.event-categories.header')}</Typography>
                </div>
                <Chip 
                  label={updatedEventData.kategorija ? getCategoryDisplayName(updatedEventData.kategorija) : ''} 
                  color="primary" 
                  className={styles.detailChip}
                  size="medium"
                />
              </div>
              
              <div className={styles.detailItem}>
                <div className={styles.detailLabel}>
                  <PeopleIcon className={styles.detailIcon} />
                  <Typography variant="body2" fontWeight="600">{t('edit-event.overview.event-details.suppliers-categories.header')}</Typography>
                </div>
                <div className={styles.suppliersGrid}>
                  {updatedEventData.dobavljaciKategorije
                    .slice(0, showAllSuppliers ? undefined : 6) // Prikaži prvih 6 ili sve
                    .map((category, idx) => (
                    <Chip
                      key={idx}
                      label={getSupplierCategoryDisplayName(category)}
                      variant="outlined"
                      size="small"
                      className={styles.supplierChip}
                    />
                  ))}
                </div>
                {updatedEventData.dobavljaciKategorije.length > 6 && (
                  <button
                    className={styles.showAllCategoriesButton}
                    onClick={() => setShowAllSuppliers(!showAllSuppliers)}
                  >
                    {showAllSuppliers ? t('edit-event.overview.event-details.show-less') : `${t('edit-event.overview.event-details.show-all')} (${updatedEventData.dobavljaciKategorije.length})`}
                  </button>
                )}
              </div>

              {/* Prikaži tipove ulaznica samo ako događaj nije besplatan */}
              {!isFreeEvent() ? (
                <div className={styles.detailItem}>
                  <div className={styles.detailLabel}>
                    <TicketIcon className={styles.detailIcon} />
                    <Typography variant="body2" fontWeight="600">{t('edit-event.overview.event-details.ticket-types.header')}</Typography>
                  </div>
                  <div className={styles.ticketsGrid}>
                    {loadingTickets ? (
                      <Typography variant="body2" color="text.secondary">
                        {t('edit-event.overview.event-details.ticket-types.loading-data')}
                      </Typography>
                    ) : (
                      <>
                        {calculateTicketSales()
                          .slice(0, showAllTickets ? undefined : 4) // Prikaži prvih 4 ili sve
                          .map((tip, idx) => (
                          <div key={idx} className={styles.ticketType}>
                            <div className={styles.ticketHeader}>
                              <Typography variant="body2" fontWeight="600">{tip.tip}</Typography>
                            </div>
                            
                            <div className={styles.ticketStats}>
                              <Typography variant="caption" color="text.secondary">
                              {t('edit-event.overview.event-details.ticket-types.sold')}: {tip.prodato}/{tip.kolicina}
                              </Typography>
                              <LinearProgress 
                                variant="determinate" 
                                value={tip.progress}
                                className={styles.ticketProgress}
                              />
                            </div>
                          </div>
                        ))}
                        {calculateTicketSales().length > 4 && (
                          <button
                            className={styles.showAllCategoriesButton}
                            onClick={() => setShowAllTickets(!showAllTickets)}
                          >
                            {showAllTickets ? t('edit-event.overview.event-details.show-less') : `${t('edit-event.overview.event-details.show-all-types')} (${calculateTicketSales().length})`}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className={styles.detailItem}>
                  <div className={styles.detailLabel}>
                    <TicketIcon className={styles.detailIcon} />
                    <Typography variant="body2" fontWeight="600">{t('edit-event.overview.event-details.ticket-types.header')}</Typography>
                  </div>
                  <div className={styles.freeEventInfo}>
                    <div className={styles.freeEventCard}>
                      <div className={styles.freeEventContent}>
                        <Typography variant="body2" fontWeight="600" color="#10B981">
                          {t('edit-event.overview.event-details.free-event.header')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t('edit-event.overview.event-details.free-event.text')}
                        </Typography>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal za prikaz slike */}
      <Modal
        open={!!selectedImage}
        onClose={handleCloseModal}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 2,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '70vw',
            height: '80vh',
            bgcolor: 'background.paper',
            borderRadius: 2,
            boxShadow: 24,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Slika */}
          {selectedImage && (
            <img
              src={selectedImage}
              alt={`Slika događaja ${currentImageIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
              }}
            />
          )}

          {/* Strelice za navigaciju */}
          {(() => {
            const images = showOriginalInModal ? originalImages : scaledImages;
            return images && images.length > 1 ? (
              <>
                <IconButton
                  onClick={handlePreviousImage}
                  sx={{
                    position: 'absolute',
                    left: 16,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    bgcolor: 'rgba(0,0,0,0.6)',
                    color: 'white',
                    zIndex: 2,
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                  }}
                >
                  <ChevronLeftIcon />
                </IconButton>

                <IconButton
                  onClick={handleNextImage}
                  sx={{
                    position: 'absolute',
                    right: 16,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    bgcolor: 'rgba(0,0,0,0.6)',
                    color: 'white',
                    zIndex: 2,
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                  }}
                >
                  <ChevronRightIcon />
                </IconButton>
              </>
            ) : null;
          })()}

          {/* Dugme za zatvaranje */}
          <IconButton
            onClick={handleCloseModal}
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              bgcolor: 'rgba(0,0,0,0.6)',
              color: 'white',
              zIndex: 2,
              '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
            }}
          >
            <CloseIcon />
          </IconButton>

          {/* Toggle dugme za kvalitet slika */}
          {(originalImages && originalImages.length > 0) || (updatedEventData?.slike && updatedEventData.slike.length > 0) ? (
            <Button
              variant="contained"
              onClick={handleToggleImageQuality}
              disabled={loadingOriginalImages}
              sx={{
                position: 'absolute',
                top: 16,
                left: 16,
                bgcolor: 'rgba(0,0,0,0.6)',
                color: 'white',
                zIndex: 2,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                fontSize: '0.75rem',
                padding: '4px 12px',
              }}
            >
              {loadingOriginalImages ? t('edit-event.overview.loading') : (showOriginalInModal ? t('edit-event.overview.event-pictures.edit-picture-modal.scaled') : t('edit-event.overview.event-pictures.edit-picture-modal.original'))}
            </Button>
          ) : null}

          {/* Indikator slike */}
          {(() => {
            const images = showOriginalInModal ? originalImages : scaledImages;
            return images && images.length > 1 ? (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 16,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  gap: 1,
                  bgcolor: 'rgba(0,0,0,0.6)',
                  borderRadius: 1,
                  padding: '4px 8px',
                }}
              >
                {Array.from({ length: images.length }).map((_, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: idx === currentImageIndex ? 'white' : 'rgba(255,255,255,0.5)',
                    }}
                  />
                ))}
              </Box>
            ) : null;
          })()}
        </Box>
      </Modal>

      {/* Modal za uređivanje slika */}
      <Modal
        open={imageManagerModalOpen}
        onClose={() => setImageManagerModalOpen(false)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 2,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '90vw',
            height: '90vh',
            bgcolor: 'background.paper',
            borderRadius: 2,
            boxShadow: 24,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: 16,
              left: 16,
              zIndex: 1,
            }}
          >
            <IconButton onClick={() => setImageManagerModalOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box
            sx={{
              flexGrow: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              p: 2,
            }}
          >
            <React.Suspense fallback={<LinearProgress />}>
              <ImageManager 
                eventData={updatedEventData} 
                onImagesUpdate={handleImagesUpdate}
                onClose={() => setImageManagerModalOpen(false)}
              />
            </React.Suspense>
          </Box>
        </Box>
      </Modal>
    </div>
  );
} 