import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  FormControlLabel,
  Checkbox,
  Box,
  CircularProgress,
  Alert,
  TextField,
  Switch,
  Divider,
  Grid
} from '@mui/material';
import { eventService } from '../../../services/eventService';
import { useTranslation } from "react-i18next"

import config from '../../../config.js';

const EditResourceModal = ({ open, onClose, eventData, supplier, resource, onSuccess, isEventFinished }) => {
  const { t } = useTranslation()

  const [selectedDays, setSelectedDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // State za rezervaciju
  const [rezervacija, setRezervacija] = useState({
    ZaRezervaciju: false,
    Cena: 0,
    Kolicina: 0,
    Rezervisano: 0
  });
  
  // State za besplatan resurs
  const [isFreeResource, setIsFreeResource] = useState(false);

  // Inicijalizuj selektovane dane na osnovu specifičnog resursa
  useEffect(() => {
    if (open && eventData && eventData.dani && resource) {
      const currentDays = [];
      eventData.dani.forEach((dan, index) => {
        // Proveri da li je ovaj specifični resurs prijavljen za ovaj dan
        if (dan.prijavljeniResursi && dan.prijavljeniResursi.some(r => 
          r.resourceId === resource.id && r.supplierId === supplier?.id
        )) {
          currentDays.push(index);
        }
      });
      setSelectedDays(currentDays);
    }
  }, [open, eventData, supplier, resource]);

  // Inicijalizuj rezervaciju na osnovu postojećih podataka
  useEffect(() => {
    if (open && resource) {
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
      
      const rezervacijaData = {
        ZaRezervaciju: currentResource.rezervacija?.zaRezervaciju || false,
        Cena: currentResource.rezervacija?.cena || 0,
        Kolicina: currentResource.rezervacija?.kolicina || 0,
        Rezervisano: currentResource.rezervacija?.rezervisano || 0
      };
      
      setRezervacija(rezervacijaData);
      
      // Proveri da li je resurs besplatan (cena = 0)
      setIsFreeResource((currentResource.rezervacija?.cena || 0) === 0);
    }
  }, [open, resource, eventData]);

  const handleDayToggle = (dayIndex) => {
    setSelectedDays(prev => {
      if (prev.includes(dayIndex)) {
        return prev.filter(index => index !== dayIndex);
      } else {
        return [...prev, dayIndex];
      }
    });
  };

  const handleRezervacijaChange = (field, value) => {
    setRezervacija(prev => {
      const newRezervacija = { ...prev, [field]: value };
      
      // Ako se isključuje rezervacija, resetuj cenu i količinu
      if (field === 'ZaRezervaciju' && !value) {
        newRezervacija.Cena = 0;
        newRezervacija.Kolicina = 0;
        // Automatski označi kao besplatan resurs kada se isključi rezervacija
        setIsFreeResource(true);
      }
      
      // Ako se uključuje rezervacija, odštikli besplatan resurs
      if (field === 'ZaRezervaciju' && value) {
        setIsFreeResource(false);
      }
      
      return newRezervacija;
    });
  };
  
  const handleFreeResourceChange = (checked) => {
    setIsFreeResource(checked);
    if (checked) {
      // Ako se označi kao besplatan, postavi cenu na 0
      setRezervacija(prev => ({ ...prev, Cena: 0 }));
    } else {
      // Ako se odznači kao besplatan, ostavi trenutnu cenu ili postavi na prazno
      setRezervacija(prev => ({ ...prev, Cena: prev.Cena || 0 }));
    }
  };

  const handleSave = async () => {
    if (!eventData?.id || !supplier?.id || !resource?.id) {
      setError(t('edit-event.event-suppliers.edit-resource-modal.missing-data'));
      return;
    }

    // Validacija za rezervaciju
    if (rezervacija.ZaRezervaciju) {
      if (rezervacija.Cena < 0) {
        setError(t('edit-event.event-suppliers.snackbar-messages.editing.negative-price'));
        return;
      }
      if (rezervacija.Kolicina <= 0) {
        setError(t('edit-event.event-suppliers.snackbar-messages.editing.negative-quantity'));
        return;
      }
      // Ako nije besplatan resurs, cena mora biti veća od 0
      if (!isFreeResource && rezervacija.Cena <= 0) {
        setError(t('edit-event.event-suppliers.snackbar-messages.editing.negative-price'));
        return;
      }
    }

    setLoading(true);
    setError(null);

    try {
      // Ažuriraj dane
      await eventService.updateResourceDays(eventData.id, supplier.id, resource.id, selectedDays);
      
      // Ažuriraj rezervaciju
      await updateResourceRezervacija(eventData.id, resource.id, rezervacija);
      
      // Osveži podatke o događaju
      if (onSuccess) {
        onSuccess();
      }
      
      onClose();
    } catch (err) {
      setError(err.message || t('edit-event.event-suppliers.edit-resource-modal.update-days-error'));
    } finally {
      setLoading(false);
    }
  };

  const updateResourceRezervacija = async (eventId, resourceId, rezervacijaData) => {
    try {
              const response = await fetch(`${config.BACKEND_BASE_URL}/api/Event/${eventId}/resource/${resourceId}/rezervacija`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(rezervacijaData)
      });

      if (!response.ok) {
        throw new Error('Greška pri ažuriranju rezervacije');
      }
    } catch (error) {
      throw new Error(`Greška pri ažuriranju rezervacije: ${error.message}`);
    }
  };

  const handleCancel = () => {
    setSelectedDays([]);
    setRezervacija({
      ZaRezervaciju: false,
      Cena: 0,
      Kolicina: 0,
      Rezervisano: 0
    });
    setError(null);
    onClose();
  };

  if (!eventData || !supplier || !resource) {
    return null;
  }

  return (
    <>
      <Dialog 
        open={open} 
        onClose={handleCancel} 
        maxWidth="sm" 
        fullWidth
        disableScrollLock
        sx={{
          '& .MuiDialog-paper': {
            margin: 0,
          },
          '& .MuiBackdrop-root': {
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          },
        }}
      >
        <DialogTitle>
          {t('edit-event.event-suppliers.edit-resource-modal.edit-days')}: {resource.naziv || resource.Naziv}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          {t('edit-event.event-suppliers.edit-resource-modal.supplier')}: {supplier.organizacija?.naziv || `${supplier.ime} ${supplier.prezime}`}
          </Typography>
          
          {/* Rezervacija sekcija */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('edit-event.event-suppliers.edit-resource-modal.reservation.header')}
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={rezervacija.ZaRezervaciju}
                        onChange={(e) => handleRezervacijaChange('ZaRezervaciju', e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label={t('edit-event.event-suppliers.edit-resource-modal.reservation.available-for-reservation')}
                  />
                  {rezervacija.ZaRezervaciju && (
                    <Typography variant="body2" color="textSecondary">
                      {t('edit-event.event-suppliers.edit-resource-modal.reservation.currently-reserved')}: {rezervacija.Rezervisano} {t('edit-event.event-suppliers.edit-resource-modal.reservation.pieces')}
                    </Typography>
                  )}
                </Box>
              </Grid>
              
              {rezervacija.ZaRezervaciju && (
                <>
                    <Grid item xs={6}>
                     <TextField
                       fullWidth
                       minRows={1}
                       multiline
                       label={t('edit-event.event-suppliers.edit-resource-modal.reservation.price')}
                       type="text"
                       value={rezervacija.Cena === 0 ? '' : rezervacija.Cena.toString()}
                           onChange={(e) => {
                           const value = e.target.value;
                           // Dozvoli samo brojeve i tačku
                           if (/^\d*\.?\d*$/.test(value) || value === '') {
                             const numValue = value === '' ? 0 : parseFloat(value);
                             if (!isNaN(numValue) && numValue >= 0) {
                               handleRezervacijaChange('Cena', numValue);
                             }
                           }
                         }}
                       disabled={loading || isFreeResource}
                     />
                   </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      minRows={1}
                      multiline
                      label={t('edit-event.event-suppliers.edit-resource-modal.reservation.quantity-text')}
                      type="text"
                      value={rezervacija.Kolicina === 0 ? '' : rezervacija.Kolicina.toString()}
                                              onChange={(e) => {
                          const value = e.target.value;
                          // Dozvoli samo brojeve
                          if (/^\d*$/.test(value) || value === '') {
                            const numValue = value === '' ? 0 : parseInt(value);
                            if (!isNaN(numValue) && numValue >= 0) {
                              handleRezervacijaChange('Kolicina', numValue);
                            }
                          }
                        }}
                        disabled={loading}
                     />
                   </Grid>
                   
                   {/* Checkbox za besplatan resurs */}
                   <Grid item xs={12}>
                     <FormControlLabel
                       control={
                         <Checkbox
                           checked={isFreeResource}
                           onChange={(e) => handleFreeResourceChange(e.target.checked)}
                           disabled={loading}
                         />
                       }
                       label={t('edit-event.event-suppliers.edit-resource-modal.free-resource')}
                     />
                   </Grid>
                 </>
               )}
            </Grid>
          </Box>
          
          <Divider sx={{ my: 2 }} />
          
          <Typography variant="h6" sx={{ mb: 2 }}>
          {t('edit-event.event-suppliers.edit-resource-modal.select-days')}:
          </Typography>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {eventData.dani?.map((dan, index) => (
                              <FormControlLabel
                  key={index}
                  control={
                                    <Checkbox
                  checked={selectedDays.includes(index)}
                  onChange={() => handleDayToggle(index)}
                  disabled={loading}
                />
                }
                  label={`${dan.naziv || `${t('edit-event.event-suppliers.edit-resource-modal.day')} ${index + 1}`} - ${new Date(dan.datum || dan.Datum).toLocaleDateString('sr-RS')}`}
                />
            ))}
          </Box>

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
            {t('edit-event.event-suppliers.edit-resource-modal.note')}.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancel} disabled={loading}>
            {t('edit-event.event-suppliers.edit-resource-modal.cancel')}
          </Button>
          <Button 
            onClick={handleSave} 
            variant="contained" 
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? t('edit-event.event-suppliers.edit-resource-modal.saving') : t('edit-event.event-suppliers.edit-resource-modal.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default EditResourceModal; 