import React, { useState } from 'react';
import { 
  Button, 
  IconButton, 
  Tooltip, 
  Box, 
  Typography,
  Snackbar,
  Alert
} from '@mui/material';
import { 
  FaPlus as AddIcon,
  FaTrash as DeleteIcon,
  FaStar as StarIcon,
  FaRegStar as StarBorderIcon
} from 'react-icons/fa';
import { eventService } from '../../services/eventService';
import { useTranslation } from "react-i18next"
import styles from './styles/ImageManager.module.css';

const ImageManager = ({ eventData, onImagesUpdate, onClose }) => {
  const { t } = useTranslation()

  const [isEditing, setIsEditing] = useState(false);
  const [newImages, setNewImages] = useState([]);
  const [currentImages, setCurrentImages] = useState(eventData?.slike || []);
  const [isSaving, setIsSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Konvertuj File objekte u base64
  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // Ukloni "data:image/jpeg;base64," prefiks
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  // Dodavanje novih slika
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
      setSnackbar({
        open: true,
        message: `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.invalid-format')}: ${fileNames}`,
        severity: 'error'
      });
      return;
    }
    
    // Proveri veličinu fajlova (10MB limit)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB u bajtovima
    const oversizedFiles = files.filter(file => file.size > MAX_FILE_SIZE);
    
    if (oversizedFiles.length > 0) {
      const fileNames = oversizedFiles.map(f => f.name).join(', ');
      setSnackbar({
        open: true,
        message: `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.big-files')}: ${fileNames}`,
        severity: 'error'
      });
      return;
    }
    
    // Proveri duplikate po imenu fajla
    const existingNames = currentImages.map(img => img.name || '');
    const newFiles = files.filter(f => !existingNames.includes(f.name));
    
    if (newFiles.length === 0) {
      setSnackbar({
        open: true,
        message: `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.existing-pictures')}`,
        severity: 'warning'
      });
      return;
    }

    // Konvertuj fajlove u base64
    const base64Images = [];
    for (const file of newFiles) {
      try {
        const base64 = await fileToBase64(file);
        base64Images.push({
          base64: base64,
          banner: false,
          name: file.name
        });
      } catch (error) {
        console.error('Error converting file to base64:', error);
        setSnackbar({
          open: true,
          message: `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.convert-error')} ${file.name}`,
          severity: 'error'
        });
      }
    }

    setNewImages(prev => [...prev, ...base64Images]);
  };

  // Postavljanje/uklanjanje banner slike
  const handleSetBanner = (index, isNewImage = false) => {
    if (isNewImage) {
      setNewImages(prev => {
        const updated = prev.map((img, i) => ({
          ...img,
          banner: i === index ? !img.banner : false
        }));
        return updated;
      });
      // Resetuj banner sa postojećih slika
      setCurrentImages(prev => prev.map(img => ({ ...img, banner: false })));
    } else {
      setCurrentImages(prev => {
        const updated = prev.map((img, i) => ({
          ...img,
          banner: i === index ? !img.banner : false
        }));
        return updated;
      });
      // Resetuj banner sa novih slika
      setNewImages(prev => prev.map(img => ({ ...img, banner: false })));
    }
  };

  // Uklanjanje slike
  const handleRemoveImage = (index, isNewImage = false) => {
    if (isNewImage) {
      setNewImages(prev => {
        const updated = prev.filter((_, i) => i !== index);
        return updated;
      });
    } else {
      setCurrentImages(prev => {
        const updated = prev.filter((_, i) => i !== index);
        return updated;
      });
    }
  };

  // Provera da li postoji bar jedna baner slika
  const hasBannerImage = () => {
    return [...currentImages, ...newImages].some(img => img.banner);
  };

  // Sačuvaj promene
  const handleSave = async () => {
    // Provera da li postoji bar jedna baner slika
    if (!hasBannerImage()) {
      setSnackbar({
        open: true,
        message: t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.no-banner-selected'),
        severity: 'error'
      });
      return;
    }

    setIsSaving(true);
    
    try {
      // Kombinuj postojeće i nove slike
      const allImages = [...currentImages, ...newImages];
      
      // Ukloni name polje jer backend ne očekuje to
      const imagesForBackend = allImages.map(img => ({
        base64: img.base64,
        banner: img.banner
      }));

      await eventService.updateEventImages(eventData.id, imagesForBackend);
      
      // Ažuriraj parent komponentu
      if (onImagesUpdate) {
        onImagesUpdate(allImages);
      }
      
      setSnackbar({
        open: true,
        message: `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.succesfull-edit')}`,
        severity: 'success'
      });
      
      setIsEditing(false);
      setNewImages([]);
      
      // Zatvori modal nakon uspešnog čuvanja
      if (onClose) {
        onClose();
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: error.message || `${t('edit-event.overview.event-pictures.edit-picture-modal.snackbar-messages.edit-error')}`,
        severity: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Otkaži promene
  const handleCancel = () => {
    setCurrentImages(eventData?.slike || []);
    setNewImages([]);
    setIsEditing(false);
  };

  const allImages = [...currentImages, ...newImages];

  return (
    <div className={styles.imageManager}>
      <div className={styles.imageManagerHeader}>
        <Typography variant="h5" component="h3">
          {t('edit-event.overview.event-pictures.edit-picture-modal.handle-pictures')}
        </Typography>
        
        <div className={styles.imageManagerActions}>
          {!isEditing ? (
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setIsEditing(true)}
            >
              {t('edit-event.overview.event-pictures.edit-picture-modal.edit-button')}
            </Button>
          ) : (
            <>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? t('edit-event.overview.event-pictures.edit-picture-modal.saving') : t('edit-event.overview.event-pictures.edit-picture-modal.save')}
              </Button>
              <Button
                variant="outlined"
                onClick={handleCancel}
                disabled={isSaving}
              >
                {t('edit-event.overview.event-pictures.edit-picture-modal.cancel')}
              </Button>
            </>
          )}
        </div>
      </div>

      {isEditing && (
        <div className={styles.imageUploadSection}>
          <Button
            variant="outlined"
            component="label"
            startIcon={<AddIcon />}
          >
            {t('edit-event.overview.event-pictures.edit-picture-modal.add_picture')}
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/gif,image/png,image/tiff,image/x-tiff,image/psd,image/vnd.adobe.photoshop,image/svg+xml"
              hidden
              multiple
              onChange={handleFileChange}
            />
          </Button>
          <Typography variant="caption" color="text.secondary">
            {t('edit-event.overview.event-pictures.edit-picture-modal.stars-max-size-text')}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            {t('edit-event.overview.event-pictures.edit-picture-modal.supported-formats')}: JPG, PNG, GIF, TIFF, PSD, SVG
          </Typography>
        </div>
      )}

      <div className={styles.imagesGrid}>
        {/* Poruka ako nema baner slike */}
        {isEditing && !hasBannerImage() && allImages.length > 0 && (
          <div className={styles.noBannerWarning}>
            <Typography variant="body2" color="error" align="center">
              ⚠️ {t('edit-event.overview.event-pictures.edit-picture-modal.no-banner-warning')}
            </Typography>
          </div>
        )}
        
        {allImages.map((image, index) => {
          // Pravilno određivanje da li je nova slika i njen indeks u odgovarajućem nizu
          const isNewImage = index >= currentImages.length;
          const actualIndex = isNewImage ? index - currentImages.length : index;
          const isBanner = image.banner;
          
          return (
            <div key={`${isNewImage ? 'new' : 'current'}-${actualIndex}`} className={styles.imageItem}>
              <div className={`${styles.imageContainer} ${isEditing && !hasBannerImage() && !isBanner ? styles.noBannerImage : ''}`}>
                <img
                  src={`data:image/jpeg;base64,${image.base64}`}
                  alt={`Slika ${index + 1}`}
                  className={styles.imagePreview}
                />
                
                {isEditing && (
                  <>
                    <div className={styles.imageActions}>
                      <Tooltip title={isBanner ? t('edit-event.overview.event-pictures.edit-picture-modal.remove-banner') : t('edit-event.overview.event-pictures.edit-picture-modal.set-banner')}>
                        <IconButton
                          size="small"
                          onClick={() => handleSetBanner(actualIndex, isNewImage)}
                          className={styles.bannerButton}
                        >
                          {isBanner ? <StarIcon /> : <StarBorderIcon />}
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title={t('edit-event.overview.event-pictures.edit-picture-modal.remove-picture')}>
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveImage(actualIndex, isNewImage)}
                          className={styles.deleteButton}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </div>
                    
                    {isBanner && (
                      <div className={styles.bannerBadge}>
                        {t('edit-event.overview.event-pictures.edit-picture-modal.banner')}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default ImageManager;