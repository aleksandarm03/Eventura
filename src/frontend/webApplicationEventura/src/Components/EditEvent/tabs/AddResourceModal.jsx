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
  Alert
} from '@mui/material';
import { eventService } from '../../../services/eventService';
import { useTranslation } from "react-i18next"

const AddResourceModal = ({ open, onClose, eventData, supplier, onSuccess }) => {
  const { t } = useTranslation()

  const [selectedResources, setSelectedResources] = useState([]);
  const [selectedDays, setSelectedDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Inicijalizuj selektovane dane na osnovu trenutnih dana događaja
  useEffect(() => {
    if (open && eventData && eventData.dani) {
      const currentDays = [];
      eventData.dani.forEach((dan, index) => {
        // Proveri da li je supplier prijavljen za ovaj dan
        if (dan.prijavljeniDobavljaci && dan.prijavljeniDobavljaci.includes(supplier?.id)) {
          currentDays.push(index);
        }
      });
      setSelectedDays(currentDays);
    }
  }, [open, eventData, supplier]);

  // Inicijalizuj dostupne resurse (samo one koji nisu već u event-u)
  useEffect(() => {
    if (open && supplier && eventData) {
      const existingResourceIds = (eventData.resursi || eventData.Resursi || [])
        .filter(res => {
          const resVlasnikId = res.vlasnikId || res.VlasnikId;
          return resVlasnikId === supplier.id;
        })
        .map(res => res.id || res.Id);

      const availableResources = (supplier.kreiraniResursi || [])
        .filter(res => !existingResourceIds.includes(res.id));

      setSelectedResources([]);
    }
  }, [open, supplier, eventData]);

  const handleResourceToggle = (resourceId) => {
    setSelectedResources(prev => {
      if (prev.includes(resourceId)) {
        return prev.filter(id => id !== resourceId);
      } else {
        return [...prev, resourceId];
      }
    });
  };

  const handleDayToggle = (dayIndex) => {
    setSelectedDays(prev => {
      if (prev.includes(dayIndex)) {
        return prev.filter(index => index !== dayIndex);
      } else {
        return [...prev, dayIndex];
      }
    });
  };

  const handleSave = async () => {
    if (!eventData?.id || !supplier?.id || selectedResources.length === 0 || selectedDays.length === 0) {
      setError(t('edit-event.event-suppliers.add-resource-modal.select-resource-and-days'));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await eventService.addAdditionalResourcesFromSupplier(
        eventData.id, 
        supplier.id, 
        selectedResources, 
        selectedDays
      );
      
      // Osveži podatke o događaju
      if (onSuccess) {
        onSuccess();
      }
      
      onClose();
    } catch (err) {
      setError(err.message || t('edit-event.event-suppliers.add-resource-modal.add-error'));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedResources([]);
    setSelectedDays([]);
    setError(null);
    onClose();
  };

  // Dohvati dostupne resurse (samo one koji nisu već u event-u)
  const getAvailableResources = () => {
    if (!supplier || !eventData) return [];

    const existingResourceIds = (eventData.resursi || eventData.Resursi || [])
      .filter(res => {
        const resVlasnikId = res.vlasnikId || res.VlasnikId;
        return resVlasnikId === supplier.id;
      })
      .map(res => res.id || res.Id);

    return (supplier.kreiraniResursi || [])
      .filter(res => !existingResourceIds.includes(res.id));
  };

  const availableResources = getAvailableResources();

  return (
    <Dialog open={open} onClose={handleCancel} maxWidth="sm" fullWidth>
      <DialogTitle>{t('edit-event.event-suppliers.add-resource-modal.add-more-resources')}: {supplier?.ime} {supplier?.prezime}</DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('edit-event.event-suppliers.add-resource-modal.available-resources')}:
          </Typography>
          {availableResources.length === 0 ? (
            <Typography variant="body2" color="textSecondary">
              {t('edit-event.event-suppliers.add-resource-modal.no-available-resources')}.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {availableResources.map(resource => (
                <FormControlLabel
                  key={resource.id}
                  control={
                    <Checkbox
                      checked={selectedResources.includes(resource.id)}
                      onChange={() => handleResourceToggle(resource.id)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="subtitle2">
                        {resource.naziv || resource.Naziv}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {resource.tip || resource.Tip} • {resource.opis || resource.Opis}
                      </Typography>
                    </Box>
                  }
                />
              ))}
            </Box>
          )}
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            {t('edit-event.event-suppliers.add-resource-modal.select-days')}:
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {eventData?.dani?.map((dan, index) => (
              <FormControlLabel
                key={index}
                control={
                  <Checkbox
                    checked={selectedDays.includes(index)}
                    onChange={() => handleDayToggle(index)}
                  />
                }
                label={`${t('edit-event.event-suppliers.add-resource-modal.day')} ${index + 1} - ${new Date(dan.datum || dan.Datum).toLocaleDateString('sr-RS')}`}
              />
            ))}
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCancel} disabled={loading}>
          {t('edit-event.event-suppliers.add-resource-modal.cancel')}
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained" 
          disabled={loading || selectedResources.length === 0 || selectedDays.length === 0}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? t('edit-event.event-suppliers.add-resource-modal.adding') : t('edit-event.event-suppliers.add-resource-modal.add')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddResourceModal; 