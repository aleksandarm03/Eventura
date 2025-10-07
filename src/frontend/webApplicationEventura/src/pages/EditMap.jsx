import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate } from 'react-router-dom'
import { IconButton, Tooltip, Paper, Box, Typography, Divider, Chip, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material'
import { FaArrowLeft as ArrowBackIcon, FaMap as MapIcon, FaEdit as EditIcon, FaTrash as DeleteIcon } from 'react-icons/fa'
import Navbar from '../Components/Navbar'
import Map from '../Components/Map'
import Footer from '../Components/Footer'
import ResourceListPanel from '../Components/ResourceListPanel'
import DrawingTool from '../Components/DrawingTool'
import { authService } from '../services/authService'
import { eventService } from '../services/eventService'
import config from '../config.js'

const EditMap = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pendingPinId, setPendingPinId] = useState(null);
  
  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentLine, setCurrentLine] = useState([]);
  const [drawnLines, setDrawnLines] = useState([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [lineToDelete, setLineToDelete] = useState(null);
  
  // Tracking nesačuvanih izmena
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [originalDrawnLines, setOriginalDrawnLines] = useState([]);
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
  
  // State za responzivnost
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Allow only base64-provided custom icons (no public URLs)
  const isLikelyBase64 = (value) => {
    if (!value || typeof value !== 'string') return false;
    // Disallow external URLs or full data URIs; we store raw base64 only
    if (/^https?:\/\//i.test(value)) return false;
    if (/^data:/i.test(value)) return false;
    // Accept standard base64 charset (may include +, /, =)
    const base64Regex = /^[A-Za-z0-9+/=]+$/;
    return base64Regex.test(value) && value.length > 20;
  };

  const sanitizeCustomIcon = (value) => (isLikelyBase64(value) ? value : '');

  // Handle window resize for responsive layout
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    
    // Koristi eventService umesto direktnog fetch-a
    eventService.getEventById(id)
      .then(data => {
        setEvent(data);
        
        // Učitaj granice iz baze
        loadLinesFromDatabase();
        
        setLoading(false);
      })
      .catch(err => {
        console.error('Greška pri učitavanju događaja:', err);
        setError(err.message || t('editMap.fetch_error'));
        setLoading(false);
      });
  }, [id]);

  // Proveri da li ima nesačuvanih izmena
  useEffect(() => {
    const linesChanged = JSON.stringify(drawnLines) !== JSON.stringify(originalDrawnLines);
    const hasCurrentLine = currentLine.length > 0;
    setHasUnsavedChanges(linesChanged || hasCurrentLine);
  }, [drawnLines, originalDrawnLines, currentLine]);

  // Blokiranje napuštanja stranice ako ima nesačuvanih izmena
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; // Chrome zahteva ovo
        return ''; // Za starije browsere
      }
    };

    const handlePopState = (e) => {
      if (hasUnsavedChanges) {
        const shouldLeave = window.confirm(t('editMap.unsaved_changes_browser_back'));
        if (!shouldLeave) {
          // Spreci navigaciju unazad
          window.history.pushState(null, null, window.location.pathname);
        }
      }
    };

    // Dodaj event listenere
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    // Cleanup
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasUnsavedChanges, t]);

  // Funkcija za učitavanje granica iz baze
  const loadLinesFromDatabase = async () => {
    try {
      const token = authService.getToken();
      if (!token) {
        console.error('Nema token za autentifikaciju');
        return;
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      const response = await fetch(`${config.API_BASE_URL}/Event/${id}/boundaries`, {
        method: 'GET',
        headers
      });

      if (response.ok) {
        const lines = await response.json();
        console.log('Učitane granice iz baze:', lines);
        setDrawnLines(lines);
        setOriginalDrawnLines(lines); // Sačuvaj originalnu verziju
        setHasUnsavedChanges(false); // Resetuj flag nesačuvanih izmena
      } else {
        console.error(t('editMap.fetch_error'), response.status);
      }
    } catch (error) {
      console.error(t('editMap.fetch_error'), error);
    }
  };

  // Handler za izmenu resursa
  const handleEditResource = (res, newData) => {
    setEvent(prev => ({
      ...prev,
      resursi: prev.resursi.map(r =>
        r.id === res.id
          ? (() => {
              const sanitizedIcon = sanitizeCustomIcon(newData.customIcon ?? r.customIcon);
              const nextIconType = sanitizedIcon ? 'custom' : 'default';
              return {
                ...r,
                ...newData,
                customIcon: sanitizedIcon,
                iconType: nextIconType
              };
            })()
          : r
      )
    }));
  };

  // Handler za brisanje celog resursa sa svim njegovim markerima
  const handleDeleteResource = (res) => {
    if (!window.confirm(t('editMap.confirm_remove_resource_markers', { name: res.naziv }))) return;
    setEvent(prev => {
      const updatedLokacije = [...prev.lokacije];
      if (updatedLokacije.length > 0) {
        updatedLokacije[0] = {
          ...updatedLokacije[0],
          markeri: (updatedLokacije[0].markeri || []).filter(m => m.naziv !== res.naziv)
        };
      }
      return {
        ...prev,
        lokacije: updatedLokacije,
        resursi: prev.resursi.filter(r => r.id !== res.id) // Ukloni i sam resurs
      };
    });
  };

  // Handler za brisanje pojedinačnog markera (poziva se iz Map komponente)
  const handleDeleteMarker = (markerToDelete) => {
    setEvent(prev => {
      const updatedLokacije = [...prev.lokacije];
      if (updatedLokacije.length > 0) {
        updatedLokacije[0] = {
          ...updatedLokacije[0],
          markeri: (updatedLokacije[0].markeri || []).filter(m => 
            // Identifikuj marker po koordinatama i nazivu
            !(m.lat === markerToDelete.lat && 
              m.lon === markerToDelete.lon && 
              m.naziv === markerToDelete.naziv &&
              m.boja === markerToDelete.boja)
          )
        };
      }
      return {
        ...prev,
        lokacije: updatedLokacije
      };
    });
  };

  // Handler za klik na Dodaj
  const handleRequestPinLocation = (res) => {
    setPendingPinId(res.id);
  };

  // Handler za klik na mapu
  const handleMapClick = (lat, lng, isDoubleClick = false, action = null, isRightClick = false) => {
    console.log('Map click:', { lat, lng, isDrawing, isDoubleClick, action, isRightClick }); // Debug log
    
    // Ako je akcija čuvanje granica
    if (action === 'save-lines') {
      console.log('Pozivam saveLinesToDatabase za ručno čuvanje'); // Debug log
      saveLinesToDatabase(drawnLines);
      return;
    }
    
    if (isDrawing) {
      // Desni klik za undo
      if (isRightClick) {
        handleUndo();
        return;
      }
      
      if (isDoubleClick) {
        console.log('Double click - završavam crtanje'); // Debug log
        // Završi crtanje na dvoklik
        handleStopDrawing();
        return;
      }
      // Dodaj tačku u trenutnu granicu
      const newPoint = { lat, lng };
      console.log('Dodajem tačku:', newPoint); // Debug log
      setCurrentLine(prev => [...prev, newPoint]);
      return;
    }
    
    if (!pendingPinId) return;
    const pendingResource = event.resursi.find(r => r.id === pendingPinId);
    if (!pendingResource) return;
    setEvent(prev => {
      const newMarker = {
        lat,
        lon: lng,
        naziv: pendingResource.naziv,
        boja: pendingResource.boja || 'red',
        velicina: pendingResource.velicina || 'medium',
        oblik: pendingResource.oblik || 'default',
        customIcon: sanitizeCustomIcon(pendingResource.customIcon || ''),
        iconType: isLikelyBase64(pendingResource.customIcon || '') ? 'custom' : 'default'
      };
      const updatedLokacije = [...prev.lokacije];
      if (updatedLokacije.length > 0) {
        updatedLokacije[0] = {
          ...updatedLokacije[0],
          markeri: [...(updatedLokacije[0].markeri || []), newMarker]
        };
      }
      return {
        ...prev,
        lokacije: updatedLokacije
      };
    });
    setPendingPinId(null);
  };

  // Handler za dodavanje novog resursa
  const handleAddNewResource = (newRes) => {
    const sanitizedIcon = sanitizeCustomIcon(newRes.customIcon);
    setEvent(prev => ({
      ...prev,
      resursi: [
        ...prev.resursi,
        { 
          ...newRes, 
          id: Date.now().toString(),
          customIcon: sanitizedIcon,
          iconType: sanitizedIcon ? 'custom' : 'default'
        }
      ]
    }));
  };

  // Drawing handlers
  const handleStartDrawing = () => {
    setIsDrawing(true);
    setCurrentLine([]);
  };

  const handleStopDrawing = () => {
    if (currentLine.length >= 2) {
      // Dodaj granicu u listu nacrtanih granica
      const newLine = {
        id: Date.now().toString(),
        points: [...currentLine],
        color: '#ff4444',
        weight: 3
      };
      setDrawnLines(prev => [...prev, newLine]);
      
      // Automatski sačuvaj granice u bazu
      saveLinesToDatabase([...drawnLines, newLine]);
    }
    setIsDrawing(false);
    setCurrentLine([]);
  };

  // Undo funkcija - ukloni poslednju tačku iz trenutne linije
  const handleUndo = () => {
    if (currentLine.length > 0) {
      setCurrentLine(prev => prev.slice(0, -1));
    }
  };

  // Clear All funkcija - obriši sve nacrtane granice
  const handleClearAll = () => {
    if (window.confirm(t('editMap.confirm_clear_all_boundaries'))) {
      setDrawnLines([]);
      setCurrentLine([]);
      setIsDrawing(false);
      // Sačuvaj praznu listu u bazu
      saveLinesToDatabase([]);
    }
  };

  // Funkcija za čuvanje granica u bazu
  const saveLinesToDatabase = async (lines) => {
    try {
      console.log('Pokušavam da sačuvam granice:', lines); // Debug log
      
      const token = authService.getToken();
      console.log('Token:', token); // Debug log
      
      if (!token) {
        console.error('Nema token za autentifikaciju');
        return;
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      console.log('Šaljem request na:', `${config.API_BASE_URL}/Event/${id}/boundaries`); // Debug log
      console.log('Headers:', headers); // Debug log
      console.log('Body:', JSON.stringify(lines)); // Debug log

      const response = await fetch(`${config.API_BASE_URL}/Event/${id}/boundaries`, {
        method: 'POST',
        headers,
        body: JSON.stringify(lines)
      });

      console.log('Response status:', response.status); // Debug log
      console.log('Response ok:', response.ok); // Debug log

      if (response.ok) {
        const responseText = await response.text();
        console.log('Response text:', responseText); // Debug log
        console.log('Granice uspešno sačuvane u bazu');
        
        // Ažuriraj originalnu verziju i resetuj flag nesačuvanih izmena
        setOriginalDrawnLines([...lines]);
        setHasUnsavedChanges(false);
      } else {
        const errorText = await response.text();
        console.error('Greška pri čuvanju granica:', response.status, errorText);
      }
    } catch (error) {
      console.error('Greška pri čuvanju granica:', error);
    }
  };

  // Handler za vraćanje nazad
  const handleGoBack = () => {
    if (hasUnsavedChanges) {
      setExitDialogOpen(true);
    } else {
      navigate(`/organizer-dashboard/edit-event/${id}`);
    }
  };

  // Potvrdno napuštanje bez čuvanja
  const handleExitWithoutSaving = () => {
    setExitDialogOpen(false);
    navigate(`/organizer-dashboard/edit-event/${id}`);
  };

  // Otkazivanje napuštanja
  const handleCancelExit = () => {
    setExitDialogOpen(false);
  };

  // Funkcija za brisanje nacrtane granice
  const handleDeleteLine = (line) => {
    setLineToDelete(line);
    setDeleteDialogOpen(true);
  };

  // Potvrda brisanja nacrtane granice
  const confirmDeleteLine = () => {
    if (lineToDelete) {
      setDrawnLines(prev => prev.filter(l => l.id !== lineToDelete.id));
      // Sačuvaj ažuriranu listu granica u bazu
      const updatedLines = drawnLines.filter(l => l.id !== lineToDelete.id);
      saveLinesToDatabase(updatedLines);
    }
    setDeleteDialogOpen(false);
    setLineToDelete(null);
  };

  // Otkazivanje brisanja
  const cancelDeleteLine = () => {
    setDeleteDialogOpen(false);
    setLineToDelete(null);
  };

  if (loading) return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontSize: '1.2rem',
      color: '#666'
    }}>
      {t('editMap.loading')}
    </div>
  );
  
  if (error) return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontSize: '1.2rem',
      color: '#d32f2f'
    }}>
      {t('editMap.error_prefix')}: {error}
    </div>
  );
  
  if (!event) return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh',
      fontSize: '1.2rem',
      color: '#666'
    }}>
      {t('editMap.no_event_data')}
    </div>
  );

  // Filtriramo resurse sa koordinatama
  const resourcesWithCoords = event.resursi?.filter(r =>
    (r.lat !== undefined && r.lng !== undefined) ||
    (r.latitude !== undefined && r.longitude !== undefined) ||
    (r.lat !== undefined && r.lon !== undefined)
  ) || [];

  // Učitaj markere iz prve lokacije
  const locationMarkers = event.lokacije && event.lokacije.length > 0
    ? event.lokacije[0].markeri || []
    : [];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }}>
      <Navbar/>
      
      {/* Modern Header */}
      <Paper 
        elevation={2} 
        sx={{ 
          p: 3, 
          mb: 2, 
          mx: 2, 
          mt: 2,
          borderRadius: 2,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white'
        }}
      >
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          flexDirection: windowWidth <= 600 ? 'column' : 'row',
          gap: windowWidth <= 600 ? 2 : 0
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Tooltip title={t('editMap.back_to_event_edit')}>
          <IconButton
            onClick={handleGoBack}
            sx={{
                  color: 'white',
                  backgroundColor: 'rgba(255,255,255,0.2)',
              '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.3)'
              }
            }}
          >
            <ArrowBackIcon />
          </IconButton>
        </Tooltip>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>
                  {t('editMap.title')}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  {t('editMap.event_label')}: {event.naziv}
                </Typography>
              </Box>
            </Box>
          </Box>
          
          <Box sx={{ 
            display: 'flex', 
            gap: 1,
            flexWrap: 'wrap',
            justifyContent: windowWidth <= 600 ? 'center' : 'flex-end'
          }}>
            {hasUnsavedChanges && (
              <Chip 
                label={t('editMap.unsaved_changes')}
                color="warning"
                variant="filled"
                sx={{ 
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: '#ff9800',
                  color: 'white'
                }}
              />
            )}
            <Chip 
              label={t('editMap.resources_count', { count: resourcesWithCoords.length })}
              sx={{ 
                backgroundColor: 'rgba(255,255,255,0.2)', 
                color: 'white',
                fontWeight: 500
              }}
            />
            <Chip 
              label={t('editMap.boundaries_count', { count: drawnLines.length })}
              color="success"
              variant="outlined"
              sx={{ fontSize: '0.75rem' }}
            />
          </Box>
        </Box>
      </Paper>
      
      {/* Main Content */}
      <Box sx={{ 
        display: 'flex', 
        flexDirection: windowWidth <= 900 ? 'column' : 'row',
        gap: 2, 
        p: 2, 
        minHeight: 'calc(100vh - 200px)' 
      }}>
        {/* Sidebar */}
        <Paper 
          elevation={3} 
          sx={{ 
            width: windowWidth <= 900 ? '100%' : 380,
            borderRadius: 2,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            order: windowWidth <= 900 ? 1 : 0
          }}
        >
          {/* Drawing Tool Section */}
          <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
            <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <EditIcon sx={{ fontSize: 20 }} />
              {t('editMap.drawing_tools')}
            </Typography>
          <DrawingTool
            isDrawing={isDrawing}
            onStartDrawing={handleStartDrawing}
            onStopDrawing={handleStopDrawing}
            drawnLinesCount={drawnLines.length}
            currentLineLength={currentLine.length}
            onUndo={handleUndo}
            onClearAll={handleClearAll}
          />
          </Box>
          
          {/* Resource Panel Section */}
          <Box sx={{ 
            flex: windowWidth <= 900 ? 'none' : 1, 
            overflow: 'hidden',
            height: windowWidth <= 900 ? '40vh' : 'auto'
          }}>
            <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                {t('editMap.resources_and_markers')}
              </Typography>
            </Box>
            <Box sx={{ 
              height: windowWidth <= 900 ? 'calc(100% - 80px)' : 'calc(100% - 80px)', 
              overflow: 'auto' 
            }}>
          <ResourceListPanel
            resources={event.resursi}
            onEdit={handleEditResource}
            onDelete={handleDeleteResource}
            onRequestPinLocation={handleRequestPinLocation}
            pendingPinId={pendingPinId}
            onAddNewResource={handleAddNewResource}
          />
            </Box>
          </Box>
        </Paper>
        
        {/* Map Section */}
        <Paper 
          elevation={3} 
          sx={{ 
            flex: windowWidth <= 900 ? 'none' : 1,
            width: windowWidth <= 900 ? '100%' : 'auto',
            height: windowWidth <= 900 ? '60vh' : 'auto',
            borderRadius: 2,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            order: windowWidth <= 900 ? 2 : 1
          }}
        >
          <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              {t('editMap.interactive_map')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('editMap.instructions')}
            </Typography>
          </Box>
          
          <Box sx={{ flex: 1, position: 'relative' }}>
          <Map
            eventResources={resourcesWithCoords}
            locationMarkers={locationMarkers}
            onMapClick={handleMapClick}
            pendingPinId={pendingPinId}
            eventId={id}
            currentLine={currentLine}
            drawnLines={drawnLines}
            isDrawing={isDrawing}
            onDeleteLine={handleDeleteLine}
            onDeleteMarker={handleDeleteMarker}
            onMarkersSaved={() => {
              eventService.getEventById(id)
                .then(data => setEvent(data))
                .catch(err => console.error('Greška pri osvežavanju događaja:', err));
            }}
          />
          </Box>
        </Paper>
      </Box>
      
   
    {/* Dialog za potvrdu brisanja nacrtane granice */}
    <Dialog
      open={deleteDialogOpen}
      onClose={cancelDeleteLine}
      aria-labelledby="delete-line-dialog-title"
      aria-describedby="delete-line-dialog-description"
    >
      <DialogTitle id="delete-line-dialog-title">
        {t('editMap.delete_boundary_title')}
      </DialogTitle>
      <DialogContent>
        <Typography>
          {t('editMap.delete_boundary_confirm')}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('editMap.action_irreversible')}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={cancelDeleteLine} color="primary">
          {t('common.cancel')}
        </Button>
        <Button onClick={confirmDeleteLine} color="error" variant="contained">
          {t('editMap.delete_button')}
        </Button>
      </DialogActions>
    </Dialog>

    {/* Dialog za potvrdu napuštanja sa nesačuvanim izmenama */}
    <Dialog
      open={exitDialogOpen}
      onClose={handleCancelExit}
      aria-labelledby="exit-dialog-title"
      aria-describedby="exit-dialog-description"
    >
      <DialogTitle id="exit-dialog-title">
        {t('editMap.unsaved_changes_title')}
      </DialogTitle>
      <DialogContent>
        <Typography>
          {t('editMap.unsaved_changes_message')}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('editMap.unsaved_changes_warning')}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCancelExit} color="primary">
          {t('editMap.stay_and_save')}
        </Button>
        <Button onClick={handleExitWithoutSaving} color="error" variant="contained">
          {t('editMap.exit_without_saving')}
        </Button>
      </DialogActions>
    </Dialog>
    </div>
  )
}

export default EditMap
