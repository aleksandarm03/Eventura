import React, { useState, useEffect } from 'react';
import { TextField, MenuItem, Typography, InputLabel, FormControl, Select, Button, FormHelperText, IconButton, FormLabel, Box, Tooltip, Chip, Modal, Alert, Snackbar } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ErrorOutline from '@mui/icons-material/ErrorOutline';

import { useTranslation } from "react-i18next"

import './styles/EventBasicInfo.css';

export default function EventBasicInfo({ form, onChange, onImagesChange, errors }) {
  const { t } = useTranslation()
  const [selectedImage, setSelectedImage] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [fileValidationErrors, setFileValidationErrors] = useState([]);
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false);
  const [showLimitTooltip, setShowLimitTooltip] = useState(false);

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

  const kategorije = [
    { display: t('create_event.form.basic_information.event_category.concert'), value: 'Koncert' },
    { display: t('create_event.form.basic_information.event_category.festival'), value: 'Festival' },
    { display: t('create_event.form.basic_information.event_category.sports'), value: 'Sportski događaj' },
    { display: t('create_event.form.basic_information.event_category.educational'), value: 'Edukativni događaj' },
    { display: t('create_event.form.basic_information.event_category.job'), value: 'Poslovni događaj' },
    { display: t('create_event.form.basic_information.event_category.exhibition-or-artistic'), value: 'Izložba i umetnički performans' },
    { display: t('create_event.form.basic_information.event_category.gaming'), value: 'Gejming i e-sport događaj' },
    { display: t('create_event.form.basic_information.event_category.other'), value: 'Ostalo' }
  ];
  
  const dobavljaciKategorije = [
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
  
  // Dodavanje novih slika na postojeće
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    
    // Proveri format fajlova - samo slike
    const allowedFormats = ['image/jpeg', 'image/jpg', 'image/gif', 'image/png', 'image/tiff', 'image/x-tiff', 'image/psd', 'image/vnd.adobe.photoshop', 'image/svg+xml'];
    const allowedExtensions = ['.jpg', '.jpeg', '.gif', '.png', '.tiff', '.tif', '.psd', '.svg'];
    
    const invalidFormats = files.filter(file => {
      // Proveri MIME type
      const hasValidMimeType = allowedFormats.includes(file.type);
      
      // Proveri ekstenziju kao backup
      const fileName = file.name.toLowerCase();
      const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
      
      return !hasValidMimeType && !hasValidExtension;
    });
    
    if (invalidFormats.length > 0) {
      const fileNames = invalidFormats.map(f => f.name).join(', ');
      setFileValidationErrors([`${t('create_event.form.overview.image_upload.invalid_format')}: ${fileNames}`]);
      return;
    }
    
    // Proveri veličinu fajlova (10MB limit)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB u bajtovima
    const oversizedFiles = files.filter(file => file.size > MAX_FILE_SIZE);
    
    if (oversizedFiles.length > 0) {
      const fileNames = oversizedFiles.map(f => f.name).join(', ');
      setFileValidationErrors([`${t('create_event.form.overview.image_upload.file_too_large')}: ${fileNames}`]);
      return;
    }
    
    // Ako nema grešaka, očisti prethodne greške
    setFileValidationErrors([]);

    // Izbegni duplikate po imenu
    const existingNames = form.slike.map(f => f.name);
    const newFiles = files.filter(f => !existingNames.includes(f.name));
    onImagesChange([...form.slike, ...newFiles]);
  };

  // Uklanjanje slike
  const handleRemoveImage = (idx) => {
    const newArr = form.slike.filter((_, i) => i !== idx);
    onImagesChange(newArr);
    
    // Ako je uklonjena banner slika, resetuj banner index
    if (form.bannerImageIndex === idx) {
      onChange('bannerImageIndex', null);
    } else if (form.bannerImageIndex > idx) {
      // Ako je banner slika posle uklonjene, smanji index
      onChange('bannerImageIndex', form.bannerImageIndex - 1);
    }
  };

  // Postavljanje/uklanjanje banner slike
  const handleSetBanner = (idx) => {
    if (form.bannerImageIndex === idx) {
      // Ako je već banner, ukloni banner status
      onChange('bannerImageIndex', null);
    } else {
      // Postavi kao banner
      onChange('bannerImageIndex', idx);
    }
  };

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

  const handleDobavljaciChange = (kategorija) => {
    const selected = form.dobavljaciKategorije || [];
    if (selected.includes(kategorija)) {
      onChange('dobavljaciKategorije', selected.filter(k => k !== kategorija));
    } else {
      onChange('dobavljaciKategorije', [...selected, kategorija]);
    }
  };

  // Funkcija za proveru da li postoje greške
  const hasErrors = () => {
    return Object.keys(errors).length > 0;
  };

  // Funkcija za prikaz grešaka u snackbar-u
  const showErrors = () => {
    if (hasErrors()) {
      setShowErrorSnackbar(true);
    }
  };

  // Funkcija za zatvaranje snackbar-a
  const handleCloseSnackbar = () => {
    setShowErrorSnackbar(false);
  };

  // Funkcija za proveru limita karaktera
  const handleKeyDown = (e, fieldName, maxLength) => {
    const currentLength = e.target.value.length;
    if (currentLength >= maxLength && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Control') {
      e.preventDefault();
      setShowLimitTooltip(true);
      setTimeout(() => setShowLimitTooltip(false), 2000);
    }
  };

  // Automatski prikaz grešaka kada se promene
  useEffect(() => {
    if (hasErrors()) {
      // Automatski prikaži greške nakon 2 sekunde
      const timer = setTimeout(() => {
        setShowErrorSnackbar(true);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [errors]);

  return (
    <div className="event-basic-info-root">
      <TextField
        className="event-basic-info-field"
        label={t('create_event.form.basic_information.event_name')}
        value={form.naziv}
        onChange={e => onChange('naziv', e.target.value)}
        onKeyDown={(e) => handleKeyDown(e, 'naziv', 100)}
        multiline
        minRows={1}
        error={!!errors.naziv}
        helperText={errors.naziv}
        required
        variant="outlined"
        inputProps={{ maxLength: 100 }}
      />
      <FormControl required error={!!errors.kategorija} className="event-basic-info-field" variant="outlined">
        <InputLabel>{t('create_event.form.basic_information.category')}</InputLabel>
        <Select
          value={form.kategorija}
          label={t('create_event.form.basic_information.category')}
          onChange={e => onChange('kategorija', e.target.value)}
          variant="outlined"
        >
          {kategorije.map(kategorija => (
            <MenuItem key={kategorija.value} value={kategorija.value}>
              {kategorija.display}
            </MenuItem>
          ))}
        </Select>
        <FormHelperText>{errors.kategorija}</FormHelperText>
      </FormControl>
      <TextField
        className="event-basic-info-field"
        label={t('create_event.form.basic_information.description')}
        value={form.opis}
        onChange={e => onChange('opis', e.target.value)}
        onKeyDown={(e) => handleKeyDown(e, 'opis', 500)}
        multiline
        minRows={3}
        error={!!errors.opis}
        helperText={errors.opis}
        required
        variant="outlined"
        inputProps={{ maxLength: 500 }}
      />
      <div className="event-basic-info-suppliers">
        <FormLabel component="legend" sx={{ mt: 2, mb: 1, fontWeight: 'bold' }}>
          {t('create_event.form.basic_information.supplier_category')}
        </FormLabel>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {dobavljaciKategorije.map((kategorija) => {
            const selected = form.dobavljaciKategorije?.includes(kategorija.value);
            return (
              <Chip
                key={kategorija.value}
                label={kategorija.display}
                onClick={() => handleDobavljaciChange(kategorija.value)}
                variant={selected ? 'filled' : 'outlined'}
                color={selected ? 'primary' : 'default'}
                clickable
                sx={{
                  fontWeight: selected ? 'bold' : 'normal',
                  transition: '0.2s',
                }}
              />
            );
          })}
        </Box>
      </div>
      <div className="event-basic-info-image-upload">
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          {t('create_event.form.basic_information.event_photos')}
          <Typography variant="caption" sx={{ ml: 1, color: '#666', fontStyle: 'italic' }}>
            ({t('create_event.form.overview.image_upload.banner_warning')})
          </Typography>
        </Typography>
        <Button variant="outlined" component="label">
          {t('create_event.form.basic_information.select_photos_btn')}
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/gif,image/png,image/tiff,image/x-tiff,image/psd,image/vnd.adobe.photoshop,image/svg+xml"
            hidden
            multiple
            onChange={handleFileChange}
          />
        </Button>
        
        {/* File validation errors display */}
        {fileValidationErrors.length > 0 && (
          <Box sx={{ mt: 2 }}>
            {fileValidationErrors.map((error, index) => (
              <Alert key={index} severity="error" sx={{ mb: 1 }}>
                {error}
              </Alert>
            ))}
          </Box>
        )}

        <Typography variant="caption" sx={{ mt: 1, color: '#666', display: 'block' }}>
          {t('create_event.form.overview.image_upload.max-size')}: 10MB
        </Typography>
        <Typography variant="caption" sx={{ mt: 1, color: '#666', display: 'block' }}>
          {t('create_event.form.overview.image_upload.supported_formats')}: JPG, PNG, GIF, TIFF, PSD, SVG
        </Typography>
        
        {/* Poruka o baner slici */}
        {form.slike && form.slike.length > 0 && form.bannerImageIndex === null && (
          <Typography variant="body2" color="warning.main" sx={{ mt: 2, p: 2, bgcolor: '#fff3cd', borderRadius: 1, border: '1px solid #ffeaa7' }}>
            ⚠️ {t('create_event.form.overview.image_upload.banner_warning')}
          </Typography>
        )}
        {form.slike && form.slike.length > 0 && (
          <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap' }}>
            {form.slike.map((file, idx) => {
              const isBanner = form.bannerImageIndex === idx;
              return (
                <div key={idx} style={{ position: 'relative', display: 'inline-block' }}>
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    style={{ 
                      width: 100, 
                      height: 100, 
                      objectFit: 'cover', 
                      borderRadius: 8, 
                      border: isBanner ? '3px solid #1976d2' : '1px solid #ccc',
                      opacity: isBanner ? 1 : 0.8,
                      cursor: 'pointer',
                      transition: 'transform 0.2s ease'
                    }}
                    onClick={() => handleImageClick(file, idx)}
                    onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
                    onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                  />
                  <div style={{ 
                    position: 'absolute', 
                    top: -8, 
                    left: -8, 
                    display: 'flex', 
                    gap: 4 
                  }}>
                    <Tooltip title={isBanner ? t('create_event.form.overview.image_upload.remove_banner') : t('create_event.form.overview.image_upload.set_banner')}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetBanner(idx);
                        }}
                        style={{ 
                          background: '#fff', 
                          boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                          color: isBanner ? '#1976d2' : '#666'
                        }}
                      >
                        {isBanner ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                  </div>
                  <div style={{ 
                    position: 'absolute', 
                    top: -8, 
                    right: -8
                  }}>
                    <Tooltip title={t('create_event.form.overview.image_upload.remove_image')}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveImage(idx);
                        }}
                        style={{ 
                          background: '#fff', 
                          boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                          color: '#f44336'
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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

      {/* Dugme za prikaz grešaka */}
      {hasErrors() && (
        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Tooltip title={t('create_event.form.tickets.snackbar.main-msg')}>
            <IconButton
              onClick={showErrors}
              color="error"
              size="large"
              sx={{
                backgroundColor: 'error.light',
                color: 'white',
                '&:hover': {
                  backgroundColor: 'error.main',
                }
              }}
            >
              <ErrorOutline />
            </IconButton>
          </Tooltip>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            {t('create_event.form.tickets.snackbar.main-msg')}
          </Typography>
        </Box>
      )}

             {/* Snackbar sa greškama */}
       <Snackbar
         open={showErrorSnackbar}
         autoHideDuration={10000}
         onClose={handleCloseSnackbar}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
       >
         <Alert 
           onClose={handleCloseSnackbar} 
           severity="error" 
           variant="filled"
           sx={{ width: '100%', maxWidth: '600px' }}
         >
           <Box sx={{ mb: 2 }}>
             <Typography variant="h6" sx={{ mb: 1 }}>
               {t('create_event.form.tickets.snackbar.header')}
             </Typography>
             {Object.entries(errors).map(([key, error]) => (
               <Typography key={key} variant="body2" sx={{ mb: 0.5 }}>
                 • {error}
               </Typography>
             ))}
           </Box>
         </Alert>
       </Snackbar>

       {/* Tooltip za limit karaktera */}
       <Snackbar
         open={showLimitTooltip}
         autoHideDuration={2000}
         onClose={() => setShowLimitTooltip(false)}
         anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
       >
         <Alert 
           onClose={() => setShowLimitTooltip(false)} 
           severity="warning" 
           variant="filled"
           sx={{ width: 'auto', minWidth: '300px' }}
         >
           {t('create_event.max-length-text')}
         </Alert>
       </Snackbar>
     </div>
   );
 }
    