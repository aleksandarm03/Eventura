import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Grid, 
  Card, 
  CardContent, 
  CardMedia, 
  Typography,
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Box,
  IconButton,
  Chip
} from '@mui/material';
import { FaPlus as AddIcon, FaTrash as DeleteIcon } from 'react-icons/fa';
import { useTranslation } from "react-i18next";
import CustomIconUpload from './CustomIconUpload';
import { authService } from '../services/authService';
import config from '../config.js';

const IconLibrary = ({ open, onClose, onSelectIcon }) => {
  const { t } = useTranslation();
  const [icons, setIcons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentUserId, setCurrentUserId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  useEffect(() => {
    const token = authService.getToken();
    if (token) {
      const decodedToken = authService.decodeToken(token);
      if (decodedToken && decodedToken.nameid) {
        setCurrentUserId(decodedToken.nameid);
      }
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadIcons();
      loadCategories();
    }
  }, [open]);

  const loadIcons = async () => {
    setLoading(true);
    try {
      const token = authService.getToken();
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Učitavamo samo ikonice trenutnog korisnika
      const response = await fetch(`${config.API_BASE_URL}/CustomIcon/my-icons`, {
        headers
      });
      if (response.ok) {
        const data = await response.json();
        setIcons(data);
      } else {
        console.error('Greška pri učitavanju ikona:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Greška pri učitavanju ikona:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const token = authService.getToken();
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${config.API_BASE_URL}/CustomIcon/categories`, {
        headers
      });
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      } else {
        console.error('Greška pri učitavanju kategorija:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Greška pri učitavanju kategorija:', error);
    }
  };

  const handleCategoryChange = (event) => {
    setSelectedCategory(event.target.value);
  };



  const handleIconSelect = (icon) => {
    onSelectIcon({
      id: icon.id,
      naziv: icon.naziv,
      slika: icon.slika,
      iconType: 'custom',
      customIcon: icon.slika
    });
    onClose();
  };

  const handleDeleteIcon = async (event, icon) => {
    event.stopPropagation(); // Sprečava otvaranje ikonice nakon brisanja
    
    if (!window.confirm(t('custom_icons.library.delete_confirm'))) {
      return;
    }

    try {
      const token = authService.getToken();
      if (!token) {
        alert(t('custom_icons.library.login_required'));
        return;
      }

      const response = await fetch(`${config.API_BASE_URL}/CustomIcon/${icon.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setIcons(prev => prev.filter(i => i.id !== icon.id));
      } else {
        const error = await response.text();
        alert(t('custom_icons.library.delete_error') + ' ' + error);
      }
    } catch (error) {
      alert(t('custom_icons.library.delete_error') + ' ' + error.message);
    }
  };

  const handleUploadSuccess = (newIcon) => {
    setIcons(prev => [newIcon, ...prev]);
    setUploadDialogOpen(false);
  };

  // Funkcija za prevod kategorija
  const translateCategory = (category) => {
    const translations = {
      'Audio': t('custom_icons.library.categories.Audio'),
      'Osvetljenje': t('custom_icons.library.categories.Osvetljenje'),
      'Ketering': t('custom_icons.library.categories.Ketering'),
      'Oprema': t('custom_icons.library.categories.Oprema'),
      'Foto/Video': t('custom_icons.library.categories.Foto/Video'),
      'Zabava': t('custom_icons.library.categories.Zabava'),
      'Obezbeđenje': t('custom_icons.library.categories.Obezbeđenje'),
      'Smeštaj': t('custom_icons.library.categories.Smeštaj'),
      'Drugo': t('custom_icons.library.categories.Drugo')
    };
    return translations[category] || category;
  };

  const filteredIcons = icons.filter(icon => {
    if (selectedCategory === 'all') return true;
    return icon.kategorija === selectedCategory;
  });

  const renderIconCard = (icon) => (
    <Grid item xs={12} sm={6} md={4} lg={3} key={icon.id}>
      <Card 
        sx={{ 
          cursor: 'pointer',
          transition: 'transform 0.2s',
          position: 'relative',
          '&:hover': {
            transform: 'scale(1.05)',
            boxShadow: 3,
            '& .delete-button': {
              opacity: 1
            }
          }
        }}
        onClick={() => handleIconSelect(icon)}
      >
        <IconButton
          className="delete-button"
          sx={{
            position: 'absolute',
            right: 4,
            top: 4,
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            opacity: 0,
            transition: 'opacity 0.2s',
            zIndex: 1,
            '&:hover': {
              backgroundColor: 'rgba(255, 0, 0, 0.1)'
            }
          }}
          onClick={(e) => handleDeleteIcon(e, icon)}
          size="small"
        >
          <DeleteIcon style={{ color: 'red' }} />
        </IconButton>
        <CardMedia
          component="img"
          height="80"
          image={`data:image/png;base64,${icon.slika}`}
          alt={icon.naziv}
          sx={{ objectFit: 'contain', p: 1 }}
        />
        <CardContent sx={{ p: 1 }}>
          <Typography variant="body2" noWrap>
            {icon.naziv}
          </Typography>
          <Chip 
            label={translateCategory(icon.kategorija)} 
            size="small" 
            variant="outlined"
          />
        </CardContent>
      </Card>
    </Grid>
  );

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">{t('custom_icons.library.my_icons')}</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setUploadDialogOpen(true)}
            >
              {t('custom_icons.library.add_new_icon')}
            </Button>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 2, pt: 2 }}>
            <FormControl fullWidth>
              <InputLabel>{t('custom_icons.library.filter_by_category')}</InputLabel>
              <Select
                value={selectedCategory}
                onChange={handleCategoryChange}
                label={t('custom_icons.library.filter_by_category')}
              >
                <MenuItem value="all">{t('custom_icons.library.categories.all')}</MenuItem>
                <MenuItem value="Audio">{t('custom_icons.library.categories.Audio')}</MenuItem>
                <MenuItem value="Osvetljenje">{t('custom_icons.library.categories.Osvetljenje')}</MenuItem>
                <MenuItem value="Ketering">{t('custom_icons.library.categories.Ketering')}</MenuItem>
                <MenuItem value="Oprema">{t('custom_icons.library.categories.Oprema')}</MenuItem>
                <MenuItem value="Foto/Video">{t('custom_icons.library.categories.Foto/Video')}</MenuItem>
                <MenuItem value="Zabava">{t('custom_icons.library.categories.Zabava')}</MenuItem>
                <MenuItem value="Obezbeđenje">{t('custom_icons.library.categories.Obezbeđenje')}</MenuItem>
                <MenuItem value="Smeštaj">{t('custom_icons.library.categories.Smeštaj')}</MenuItem>
                <MenuItem value="Drugo">{t('custom_icons.library.categories.Drugo')}</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <Typography>{t('common.loading')}</Typography>
            </Box>
          ) : filteredIcons.length === 0 ? (
            <Box sx={{ textAlign: 'center', p: 4 }}>
              <Typography color="text.secondary">
                {t('custom_icons.library.no_icons_found')}
              </Typography>
            </Box>
          ) : (
            <Grid container spacing={2}>
              {filteredIcons.map(renderIconCard)}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogActions>
      </Dialog>

      <CustomIconUpload
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onUpload={handleUploadSuccess}
      />
    </>
  );
};

export default IconLibrary;