import React, { useState } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  TextField, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Box, 
  Typography,

} from '@mui/material';
import { useTranslation } from "react-i18next";
import { authService } from '../services/authService';
import config from '../config';

const CustomIconUpload = ({ open, onClose, onUpload }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    naziv: '',
    opis: '',
    kategorija: 'custom',
    slika: null
  });
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const kategorije = [
    { value: 'Audio', label: t('custom_icons.library.categories.Audio') },
    { value: 'Osvetljenje', label: t('custom_icons.library.categories.Osvetljenje') },
    { value: 'Ketering', label: t('custom_icons.library.categories.Ketering') },
    { value: 'Oprema', label: t('custom_icons.library.categories.Oprema') },
    { value: 'Foto/Video', label: t('custom_icons.library.categories.Foto/Video') },
    { value: 'Zabava', label: t('custom_icons.library.categories.Zabava') },
    { value: 'Obezbeđenje', label: t('custom_icons.library.categories.Obezbeđenje') },
    { value: 'Smeštaj', label: t('custom_icons.library.categories.Smeštaj') },
    { value: 'Drugo', label: t('custom_icons.library.categories.Drugo') }
  ];

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Provera tipa fajla
      if (!file.type.startsWith('image/')) {
        alert(t('custom_icons.errors.invalid_file_type'));
        return;
      }

      // Provera veličine fajla (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert(t('custom_icons.errors.file_too_large'));
        return;
      }

      setFormData(prev => ({ ...prev, slika: file }));

      // Kreiranje preview-a
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!formData.naziv || !formData.slika) {
      alert(t('custom_icons.errors.missing_fields'));
      return;
    }

    setLoading(true);
    try {
      // Konvertovanje slike u base64
      const base64 = await convertImageToBase64(formData.slika);
      
      const iconData = {
        naziv: formData.naziv,
        opis: formData.opis,
        kategorija: formData.kategorija,
        slika: base64
      };

      const token = authService.getToken();
      console.log('Token for CustomIcon upload:', token ? 'Token exists' : 'No token');
      
      if (!token) {
        alert(t('custom_icons.library.login_required'));
        return;
      }

      console.log('Sending CustomIcon upload request with token:', token.substring(0, 20) + '...');
      
      const response = await fetch(`${config.API_BASE_URL}/CustomIcon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(iconData)
      });

      console.log('CustomIcon upload response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        onUpload(result);
        handleClose();
      } else {
        const error = await response.text();
        alert(t('custom_icons.errors.upload_failed') + ': ' + error);
      }
    } catch (error) {
      alert(t('custom_icons.errors.upload_failed') + ': ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const convertImageToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        // Uklanjanje data:image/...;base64, prefiksa
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleClose = () => {
    setFormData({
      naziv: '',
      opis: '',
      kategorija: 'custom',
      slika: null
    });
    setPreview(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t('custom_icons.upload.title')}</DialogTitle>
      <DialogContent sx={{ pt: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label={t('custom_icons.form.name')}
            value={formData.naziv}
            onChange={(e) => setFormData(prev => ({ ...prev, naziv: e.target.value }))}
            fullWidth
            required
          />
          
          <TextField
            label={t('custom_icons.form.description')}
            value={formData.opis}
            onChange={(e) => setFormData(prev => ({ ...prev, opis: e.target.value }))}
            fullWidth
            multiline
            rows={3}
          />
          
          <FormControl fullWidth>
            <InputLabel>{t('custom_icons.form.category')}</InputLabel>
            <Select
              value={formData.kategorija}
              onChange={(e) => setFormData(prev => ({ ...prev, kategorija: e.target.value }))}
              label={t('custom_icons.form.category')}
            >
              {kategorije.map(kat => (
                <MenuItem key={kat.value} value={kat.value}>
                  {kat.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <Box>
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="icon-file-input"
              type="file"
              onChange={handleFileChange}
            />
            <label htmlFor="icon-file-input">
              <Button variant="outlined" component="span" fullWidth>
                {t('custom_icons.form.choose_file')}
              </Button>
            </label>
          </Box>
          
          {preview && (
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {t('custom_icons.form.preview')}:
              </Typography>
              <img 
                src={preview} 
                alt="Preview" 
                style={{ 
                  maxWidth: '100px', 
                  maxHeight: '100px',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }} 
              />
            </Box>
          )}
          
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          {t('common.cancel')}
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={loading || !formData.naziv || !formData.slika}
        >
          {loading ? t('common.uploading') : t('custom_icons.upload.button')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CustomIconUpload; 