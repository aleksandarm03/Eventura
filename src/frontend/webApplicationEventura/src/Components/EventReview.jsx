import React, { useState, useEffect } from 'react';
import {
  Typography,
  Button,
  Divider,
  Grid,
  Paper,
  Chip,
  Avatar,
  Alert,
  CircularProgress,
  Modal,
  Box,
  IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

import { useTranslation } from "react-i18next"

import './styles/EventReview.css';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  if (!year || !month || !day) return dateStr;
  return `${day}.${month}.${year}.`;
}

export default function EventReview({ form, onBack, onSubmit, isSubmitting, submitError, noTickets = false }) {
  const { t } = useTranslation()
  const [selectedImage, setSelectedImage] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  const ticketColors = {
    'VIP' : '#ffd700',        // Zlatna boja
    'REGULAR' : '#42a5f5',    // Plava boja
    'BESPLATNA' : '#66bb6a',  // Zelena boja
    'FREE' : '#66bb6a'        // Zelena boja
  };

  // Funkcija za dobijanje boje karte
  const getTicketColor = (tip) => {
    // Za standardne tipove, koristi predefinisane boje
    if (ticketColors[tip]) {
      return ticketColors[tip];
    }
    // Za custom tipove, koristi ljubičastu boju
    return '#9c27b0';
  };

  // Funkcija za konverziju kategorija događaja iz baze u prikazne nazive
  const getCategoryDisplayName = (categoryFromDB) => {
    const categoryMap = {
      'Koncert': t('create_event.form.basic_information.event_category.concert'),
      'Festival': t('create_event.form.basic_information.event_category.festival'), 
      'Sportski događaj': t('create_event.form.basic_information.event_category.sports'),
      'Edukativni događaj': t('create_event.form.basic_information.event_category.educational'),
      'Poslovni događaj': t('create_event.form.basic_information.event_category.job'),
      'Izložba i umetnički performans': t('create_event.form.basic_information.event_category.exhibition-or-artistic'),
      'Gejming i e-sport događaj': t('create_event.form.basic_information.event_category.gaming'),
      'Ostalo': t('create_event.form.basic_information.event_category.other')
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

  // Funkcija za dobijanje lokalizovanog imena tipa karte
  const getTicketTypeDisplayName = (tip) => {
    switch (tip) {
      case 'BESPLATNA':
        return t('create_event.form.overview.ticket_types.free');
      case 'REGULAR':
        return t('create_event.form.overview.ticket_types.regular');
      case 'VIP':
        return t('create_event.form.overview.ticket_types.vip');
      default:
        // Za custom tipove, koristi naziv direktno
        return tip;
    }
  };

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
  }, [selectedImage, currentImageIndex, form.slike]);

  // Otvaranje modala za prikaz slike
  const handleImageClick = (file, index) => {
    setSelectedImage(file);
    setCurrentImageIndex(index);
  };

  // Zatvaranje modala
  const handleCloseModal = () => {
    setSelectedImage(null);
    setCurrentImageIndex(0);
  };

  // Navigacija na sledeću sliku
  const handleNextImage = () => {
    if (form.slike.length === 0) return;
    const nextIndex = (currentImageIndex + 1) % form.slike.length;
    setCurrentImageIndex(nextIndex);
    setSelectedImage(form.slike[nextIndex]);
  };

  // Navigacija na prethodnu sliku
  const handlePreviousImage = () => {
    if (form.slike.length === 0) return;
    const prevIndex = currentImageIndex === 0 ? form.slike.length - 1 : currentImageIndex - 1;
    setCurrentImageIndex(prevIndex);
    setSelectedImage(form.slike[prevIndex]);
  };

  const groupedFields = [
    { label: t('create_event.form.overview.grouped_fields.event_name'), value: form.naziv },
    { label: t('create_event.form.overview.grouped_fields.event_desc'), value: form.opis },
    { label: t('create_event.form.overview.grouped_fields.event_category'), value: getCategoryDisplayName(form.kategorija) },
  ];

  // Funkcija za izdvajanje grada iz adrese
  const extractCityFromAddress = (address) => {
    if (!address) return '';
    
    const patterns = [
      /,\s*([^,]+?)(?:\s*,\s*[^,]+)?$/,
      /^([^,]+?)\s*,\s*[^,]+$/,
      /^([^,]+?)\s*$/,
    ];
    
    for (const pattern of patterns) {
      const match = address.match(pattern);
      if (match && match[1]) {
        const city = match[1].trim();
        const cleanCity = city.replace(/^[\d\s\-\.]+/, '').trim();
        if (cleanCity && cleanCity.length > 2) {
          return cleanCity;
        }
      }
    }
    
    const parts = address.split(/\s+/);
    if (parts.length > 0) {
      return parts[0].trim();
    }
    
    return '';
  };

  const details = [
    { label: t('create_event.form.overview.details.start_date'), value: formatDate(form.datumOd) },
    { label: t('create_event.form.overview.details.end_date'), value: formatDate(form.datumDo) },
    { label: t('create_event.form.overview.details.start_time'), value: form.vremePocetka },
    { label: t('create_event.form.overview.details.location.city'), value: form.grad },
    { label: t('create_event.form.overview.details.location.address'), value: form.adresa },
  ];

  return (
    <div className="event-review-root">
      <Typography variant="h5" gutterBottom align="center">{t('create_event.form.overview.event_overview')}</Typography>

      <Grid container spacing={3}>
        {/* OSNOVNE INFO */}
        <Grid item xs={12}>
          <Paper elevation={2} className="review-section">
            <Typography variant="h6" gutterBottom>{t('create_event.form.overview.basic_info')}</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {groupedFields.map((f, idx) => (
                <Grid item xs={12} sm={6} key={idx}>
                  <Typography variant="body2" fontWeight="bold">{f.label}</Typography>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word',
                      hyphens: 'auto'
                    }}
                  >
                    {f.value || '-'}
                  </Typography>
                </Grid>
              ))}
              
                             {/* Kategorije dobavljača */}
               {form.dobavljaciKategorije && form.dobavljaciKategorije.length > 0 && (
                 <Grid item xs={12}>
                   <Typography variant="body2" fontWeight="bold">{t('create_event.form.overview.grouped_fields.supplier_category')}</Typography>
                   <div style={{ marginTop: 8 }}>
                     {form.dobavljaciKategorije.map((category, idx) => (
                       <Chip
                         key={idx}
                         label={getSupplierCategoryDisplayName(category)}
                         color="primary"
                         variant="outlined"
                         size="small"
                         sx={{ mr: 1, mb: 1 }}
                       />
                     ))}
                   </div>
                 </Grid>
               )}
            </Grid>
          </Paper>
        </Grid>

        {/* DETALJI */}
        <Grid item xs={12}>
          <Paper elevation={2} className="review-section">
            <Typography variant="h6" gutterBottom>{t('create_event.form.overview.event_details')}</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {details.map((d, idx) => (
                <Grid item xs={12} sm={6} key={idx}>
                  <Typography variant="body2" fontWeight="bold">{d.label}</Typography>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word',
                      hyphens: 'auto'
                    }}
                  >
                    {d.value || '-'}
                  </Typography>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        {/* ULAZNICE */}
        <Grid item xs={12}>
          <Paper elevation={2} className="review-section">
            <Typography variant="h6" gutterBottom>{t('create_event.form.overview.event_tickets')}</Typography>
            <Divider sx={{ mb: 2 }} />
            {noTickets ? (
              <Typography color="primary" fontWeight="bold">
                {t('create_event.form.overview.free-event')}
              </Typography>
            ) : form.tipoviUlaznica && form.tipoviUlaznica.length > 0 ? (
              <div>
                {/* Grupišemo karte po tipu */}
                {(() => {
                  return form.tipoviUlaznica.map((ticket) => (
                    <div key={ticket.tip} className="ticket-type-section">
                      <Typography variant="subtitle1" className="ticket-type-title" data-tip={ticket.tip}>
                        {getTicketTypeDisplayName(ticket.tip)}
                      </Typography>
                      
                      {/* BUNDLE karta */}
                      {ticket.bundleKarta && (
                        <Chip
                          label={`${t("create_event.form.overview.bundle-ticket")} – ${ticket.bundleKarta.cena || 0} RSD, ${ticket.bundleKarta.kolicina} ${t("create_event.form.overview.qty")}`}
                          className="bundle-ticket"
                          data-tip={ticket.tip}
                          variant="filled"
                          sx={{ 
                            mr: 1, 
                            mb: 1, 
                            fontWeight: 'bold',
                            backgroundColor: getTicketColor(ticket.tip),
                            color: 'white'
                          }}
                        />
                      )}
                      
                      {/* Pojedinačne karte za dane */}
                      {ticket.dnevneKarte && ticket.dnevneKarte.length > 0 && (
                        <div className="daily-tickets-section">
                          <Typography variant="body2" className="daily-tickets-label">
                            {t("create_event.form.overview.daily-tickets")}:
                          </Typography>
                          {ticket.dnevneKarte.map((dnevnaKarta, idx) => (
                            <Chip
                              key={idx}
                              label={`${t("create_event.form.overview.day")} ${dnevnaKarta.dan} – ${dnevnaKarta.cena || 0} RSD, ${dnevnaKarta.kolicina} ${t("create_event.form.overview.qty")}`}
                              variant="outlined"
                              size="small"
                              className="daily-ticket-chip"
                              sx={{ 
                                mr: 1, 
                                mb: 1,
                                borderColor: getTicketColor(ticket.tip),
                                color: getTicketColor(ticket.tip)
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>
            ) : (
              <Typography>{t('create_event.form.overview.no-tickets')}</Typography>
            )}
          </Paper>
        </Grid>

        {/* SLIKE */}
        {form.slike && form.slike.length > 0 && (
          <Grid item xs={12}>
            <Paper elevation={2} className="review-section">
              <Typography variant="h6" gutterBottom>{t('create_event.form.overview.event_photos')}</Typography>
              <Divider sx={{ mb: 2 }} />
              <div className="review-images">
                {form.slike.map((file, idx) => (
                  <Avatar
                    key={idx}
                    variant="rounded"
                    src={URL.createObjectURL(file)}
                    alt={`Slika ${idx + 1}`}
                    sx={{ 
                      width: 72, 
                      height: 72, 
                      mr: 2, 
                      mb: 2,
                      cursor: 'pointer',
                      transition: 'transform 0.2s ease',
                      '&:hover': {
                        transform: 'scale(1.1)'
                      }
                    }}
                    onClick={() => handleImageClick(file, idx)}
                  />
                ))}
              </div>
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Error Alert */}
      {submitError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {submitError}
        </Alert>
      )}

      <div className="event-review-btn-row">
        <Button 
          onClick={onBack} 
          variant="outlined" 
          disabled={isSubmitting}
        >
          {t('create_event.form.overview.back_btn')}
        </Button>
        <Button 
          onClick={onSubmit} 
          variant="contained" 
          color="primary"
          disabled={isSubmitting}
          startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : null}
        >
          {isSubmitting ? 'Kreiranje događaja...' : t('create_event.form.overview.create_event_btn')}
        </Button>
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
              src={URL.createObjectURL(selectedImage)}
              alt={selectedImage.name}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
              }}
            />
          )}

          {/* Strelice za navigaciju */}
          {form.slike.length > 1 && (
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
          )}

          {/* Indikator slike i zatvaranje */}
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              display: 'flex',
              gap: 1,
              zIndex: 2,
              alignItems: 'center',
            }}
          >
            {form.slike.length > 1 && (
              <Box
                sx={{
                  bgcolor: 'rgba(0,0,0,0.8)',
                  color: 'white',
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 1,
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                }}
              >
                {currentImageIndex + 1} / {form.slike.length}
              </Box>
            )}
            <IconButton
              onClick={handleCloseModal}
              sx={{
                bgcolor: 'rgba(0,0,0,0.5)',
                color: 'white',
                '&:hover': {
                  bgcolor: 'rgba(0,0,0,0.7)',
                },
              }}
            >
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
      </Modal>
    </div>
  );
}
