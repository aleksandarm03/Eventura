import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  TextField, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel, 
  IconButton, 
  Chip, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  Divider,
  Alert,
  CircularProgress,
  Avatar,
  Tooltip
} from '@mui/material';
import { 
  FaEdit as EditIcon, 
  FaTrash as DeleteIcon, 
  FaPlus as AddIcon, 
  FaSave as SaveIcon, 
  FaTimes as CancelIcon,
  FaImage as ImageIcon,
  FaPalette as PaletteIcon,
  FaPhotoVideo as PhotoLibraryIcon
} from 'react-icons/fa';
import IconLibrary from './IconLibrary';

// Color, size, and shape options will be created dynamically using translations

export default function ResourceListPanel({ resources, markers = [], onEdit, onDelete, onRequestPinLocation, pendingPinId, onAddNewResource, onMarkerEdit, onMarkerDelete, showSnackbar }) {
  const { t } = useTranslation();
  
  // Create options with translations
  const colorOptions = [
    { value: 'red', label: t('editMap.color_options.red'), color: '#f44336' },
    { value: 'blue', label: t('editMap.color_options.blue'), color: '#2196f3' },
    { value: 'green', label: t('editMap.color_options.green'), color: '#4caf50' },
    { value: 'orange', label: t('editMap.color_options.orange'), color: '#ff9800' },
    { value: 'yellow', label: t('editMap.color_options.yellow'), color: '#ffeb3b' },
  ];

  const sizeOptions = [
    { value: 'small', label: t('editMap.size_options.small') },
    { value: 'medium', label: t('editMap.size_options.medium') },
    { value: 'large', label: t('editMap.size_options.large') },
  ];

  const shapeOptions = [
    { value: 'default', label: t('editMap.shape_options.default') },
    { value: 'circle', label: t('editMap.shape_options.circle') },
    { value: 'square', label: t('editMap.shape_options.square') },
    { value: 'star', label: t('editMap.shape_options.star') },
    { value: 'triangle', label: t('editMap.shape_options.triangle') },
    { value: 'custom', label: t('editMap.shape_options.custom') },
  ];
  const [editIdx, setEditIdx] = useState(null);
  const [editResource, setEditResource] = useState({ naziv: '', boja: '', velicina: '', oblik: '', customIcon: '', iconType: 'default' });
  const [addingNew, setAddingNew] = useState(false);
  const [newResource, setNewResource] = useState({ naziv: '', boja: 'red', velicina: 'medium', oblik: 'default', customIcon: '', iconType: 'default' });
  const [iconLibraryOpen, setIconLibraryOpen] = useState(false);
  const [selectedResourceForIcon, setSelectedResourceForIcon] = useState(null);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const handleEditClick = (idx, res) => {
    setEditIdx(idx);
    setEditResource({
      naziv: res.naziv || '',
      boja: res.boja || 'red',
      velicina: res.velicina || 'medium',
      oblik: res.oblik || 'default',
      customIcon: res.customIcon || '',
      iconType: res.iconType || 'default'
    });
    setEditDialogOpen(true);
  };

  const handleEditSave = (res) => {
    if (editResource.naziv.trim() && onEdit) {
      onEdit(res, { ...editResource });
    }
    setEditIdx(null);
    setEditResource({ naziv: '', boja: '', velicina: '', oblik: '', customIcon: '', iconType: 'default' });
    setEditDialogOpen(false);
  };

  const handleAddNew = () => {
    setAddingNew(true);
    setNewResource({ naziv: '', boja: 'red', velicina: 'medium', oblik: 'default', customIcon: '', iconType: 'default' });
    setAddDialogOpen(true);
  };

  const handleSaveNew = () => {
    if (newResource.naziv.trim() && onAddNewResource) {
      onAddNewResource({ ...newResource });
      setAddingNew(false);
      setNewResource({ naziv: '', boja: 'red', velicina: 'medium', oblik: 'default', customIcon: '', iconType: 'default' });
      setAddDialogOpen(false);
    }
  };

  const handleIconSelect = (iconData) => {
    if (selectedResourceForIcon === 'new') {
      setNewResource(prev => ({
        ...prev,
        customIcon: iconData.slika,
        iconType: 'custom',
        oblik: 'custom'
      }));
    } else if (selectedResourceForIcon === 'edit') {
      setEditResource(prev => ({
        ...prev,
        customIcon: iconData.slika,
        iconType: 'custom',
        oblik: 'custom'
      }));
    }
    setIconLibraryOpen(false);
    setSelectedResourceForIcon(null);
  };

  const openIconLibrary = (type) => {
    setSelectedResourceForIcon(type);
    setIconLibraryOpen(true);
  };

  // Direktan upload custom ikone
  const handleDirectUpload = async (event, resourceType) => {
    const file = event.target.files[0];
    if (!file) return;

    // Provera tipa fajla
    if (!file.type.startsWith('image/')) {
      if (showSnackbar) {
        showSnackbar(t('editMap.invalid_file_type'), 'error');
      }
      return;
    }

    // Provera veličine fajla (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      if (showSnackbar) {
        showSnackbar(t('editMap.file_too_large'), 'error');
      }
      return;
    }

    setUploadingIcon(true);
    try {
      // Konvertovanje slike u base64
      const base64 = await convertImageToBase64(file);
      
      if (resourceType === 'new') {
        setNewResource(prev => ({
          ...prev,
          customIcon: base64,
          iconType: 'custom',
          oblik: 'custom'
        }));
      } else if (resourceType === 'edit') {
        setEditResource(prev => ({
          ...prev,
          customIcon: base64,
          iconType: 'custom',
          oblik: 'custom'
        }));
      }
    } catch (error) {
      if (showSnackbar) {
        showSnackbar(t('editMap.image_processing_error'), 'error');
      }
    } finally {
      setUploadingIcon(false);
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

  const getColorChip = (colorValue) => {
    const color = colorOptions.find(c => c.value === colorValue);
    return (
      <Chip
        size="small"
        label={color?.label || colorValue}
        sx={{
          backgroundColor: color?.color || '#ccc',
          color: 'white',
          fontWeight: 600,
          fontSize: '0.75rem'
        }}
      />
    );
  };

  const getSizeChip = (sizeValue) => {
    const size = sizeOptions.find(s => s.value === sizeValue);
    return (
      <Chip
        size="small"
        label={size?.label || sizeValue}
        variant="outlined"
        sx={{ fontSize: '0.75rem' }}
      />
    );
  };

  const getShapeChip = (shapeValue) => {
    const shape = shapeOptions.find(s => s.value === shapeValue);
    return (
      <Chip
        size="small"
        label={shape?.label || shapeValue}
        variant="outlined"
        sx={{ fontSize: '0.75rem' }}
      />
    );
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
        <Typography variant="h6" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <PaletteIcon sx={{ fontSize: 20 }} />
          {t('editMap.resources_and_markers')}
        </Typography>
        
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddNew}
          sx={{
            background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
            '&:hover': {
              background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
            }
          }}
          fullWidth
        >
          {t('editMap.add_new_resource')}
        </Button>
      </Box>

      {/* Resources and Markers List */}
      <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
        {((resources && resources.length > 0) || (markers && markers.length > 0)) ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {/* Resources */}
            {resources && resources.map((res, idx) => {
            const isPending = pendingPinId === res.id;
            const isOtherPending = !!pendingPinId && !isPending;
            const hasCoords =
              (res.lat !== undefined && res.lng !== undefined) ||
              (res.latitude !== undefined && res.longitude !== undefined) ||
              (res.lat !== undefined && res.lon !== undefined);

            return (
                <Card
                key={res.id || idx}
                  sx={{
                    opacity: isPending ? 0.6 : 1,
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      boxShadow: 3,
                      transform: 'translateY(-1px)'
                    }
                  }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                    {res.naziv || res.name || `Resurs ${idx + 1}`}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title={t('editMap.edit_resource')}>
                          <IconButton
                            size="small"
                            onClick={() => handleEditClick(idx, res)}
                            disabled={isPending || isOtherPending}
                            sx={{ 
                              color: '#ff9800',
                              '&:hover': { backgroundColor: '#fff3e0' }
                            }}
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title={t('editMap.delete_resource')}>
                          <IconButton
                            size="small"
                            onClick={() => onDelete && onDelete(res)}
                            disabled={isPending || isOtherPending}
                            sx={{ 
                              color: '#f44336',
                              '&:hover': { backgroundColor: '#ffebee' }
                            }}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {/* Properties */}
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                      {getColorChip(res.boja || 'red')}
                      {getSizeChip(res.velicina || 'medium')}
                      {getShapeChip(res.oblik || 'default')}
                      {hasCoords && (
                        <Chip
                          size="small"
                          label={t('editMap.on_map')}
                          color="success"
                          variant="outlined"
                          sx={{ fontSize: '0.75rem' }}
                        />
                      )}
                    </Box>

                    {/* Custom Icon Preview */}
                    {res.customIcon && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <ImageIcon sx={{ fontSize: 16, color: '#666' }} />
                        <Avatar
                          src={`data:image/png;base64,${res.customIcon}`}
                          sx={{ width: 24, height: 24 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {t('editMap.custom_icon')}
                        </Typography>
                      </Box>
                    )}

                    {/* Actions */}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button
                        variant="contained"
                        size="small"
                    onClick={() => onRequestPinLocation && onRequestPinLocation(res)}
                    disabled={isOtherPending}
                        sx={{
                          background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
                          '&:hover': {
                            background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
                          }
                        }}
                      >
                        {t('editMap.add_to_map')}
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              );
            })}
            
            {/* Markers */}
            {markers && markers.map((marker, idx) => {
              const hasCoords = marker.lat !== undefined && marker.lon !== undefined;
              
              return (
                <Card
                  key={`marker-${idx}`}
                  sx={{
                    border: '2px solid #e3f2fd',
                    '&:hover': {
                      boxShadow: 3,
                      transform: 'translateY(-1px)'
                    }
                  }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a1a1a', display: 'flex', alignItems: 'center', gap: 1 }}>
                        {marker.naziv || marker.Naziv || `Marker ${idx + 1}`}
                        <Chip
                          size="small"
                          label={t('editMap.marker')}
                          color="info"
                          variant="outlined"
                          sx={{ fontSize: '0.7rem' }}
                        />
                      </Typography>
                      
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title={t('editMap.edit_marker')}>
                          <IconButton
                            size="small"
                            onClick={() => onMarkerEdit && onMarkerEdit(marker, idx)}
                            sx={{ 
                              color: '#ff9800',
                              '&:hover': { backgroundColor: '#fff3e0' }
                            }}
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title={t('editMap.delete_marker')}>
                          <IconButton
                            size="small"
                            onClick={() => onMarkerDelete && onMarkerDelete(marker)}
                            sx={{ 
                              color: '#f44336',
                              '&:hover': { backgroundColor: '#ffebee' }
                            }}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {/* Properties */}
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                      {getColorChip(marker.boja || marker.Boja)}
                      {getSizeChip(marker.velicina || marker.Velicina)}
                      {getShapeChip(marker.oblik || marker.Oblik)}
                      {hasCoords && (
                        <Chip
                          size="small"
                          label={t('editMap.on_map')}
                          color="success"
                          variant="outlined"
                          sx={{ fontSize: '0.75rem' }}
                        />
                      )}
                    </Box>

                    {/* Custom Icon Preview */}
                    {(marker.customIcon || marker.CustomIcon) && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Avatar
                          src={`data:image/png;base64,${marker.customIcon || marker.CustomIcon}`}
                          sx={{ width: 24, height: 24 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {t('editMap.custom_icon')}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </Box>
        ) : (
          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            color: '#666'
          }}>
            <PaletteIcon sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
            <Typography variant="h6" sx={{ mb: 1 }}>
              {t('editMap.no_resources')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('editMap.add_first_resource')}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Edit Dialog */}
      <Dialog 
        open={editDialogOpen} 
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(45deg, #ff9800 0%, #ff5722 100%)',
          color: 'white'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <EditIcon />
            {t('editMap.edit_resource')}
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
            <TextField
              label={t('editMap.resource_name')}
              value={editResource.naziv}
              onChange={(e) => setEditResource({ ...editResource, naziv: e.target.value })}
              fullWidth
              autoFocus
            />

            <FormControl fullWidth>
              <InputLabel>{t('editMap.color')}</InputLabel>
              <Select
                value={editResource.boja}
                onChange={(e) => setEditResource({ ...editResource, boja: e.target.value })}
                label={t('editMap.color')}
              >
                {colorOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ 
                        width: 16, 
                        height: 16, 
                        borderRadius: '50%', 
                        backgroundColor: opt.color 
                      }} />
                      {opt.label}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>{t('editMap.size')}</InputLabel>
              <Select
                value={editResource.velicina}
                onChange={(e) => setEditResource({ ...editResource, velicina: e.target.value })}
                label={t('editMap.size')}
              >
                {sizeOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>{t('editMap.shape')}</InputLabel>
              <Select
                value={editResource.oblik}
                onChange={(e) => setEditResource({ ...editResource, oblik: e.target.value })}
                label={t('editMap.shape')}
              >
                {shapeOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {editResource.oblik === 'custom' && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  {t('editMap.my_icons')}
                </Typography>
                
                <Button
                  variant="outlined"
                  startIcon={<PhotoLibraryIcon />}
                  onClick={() => openIconLibrary('edit')}
                  fullWidth
                  sx={{ py: 1.5 }}
                >
                  {t('editMap.choose_icon_from_library')}
                </Button>

                {editResource.customIcon && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                    <Avatar
                      src={`data:image/png;base64,${editResource.customIcon}`}
                      sx={{ width: 40, height: 40 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {t('editMap.selected_icon')}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setEditDialogOpen(false)}
            startIcon={<CancelIcon />}
          >
            {t('editMap.cancel')}
          </Button>
          <Button 
            onClick={() => handleEditSave(resources[editIdx])}
            variant="contained"
            startIcon={<SaveIcon />}
            sx={{
              background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
              }
            }}
          >
            {t('common.save')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add New Dialog */}
      <Dialog 
        open={addDialogOpen} 
        onClose={() => setAddDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
          color: 'white'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AddIcon />
            {t('editMap.add_new_resource')}
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
            <TextField
              label={t('editMap.resource_name')}
              value={newResource.naziv}
              onChange={(e) => setNewResource({ ...newResource, naziv: e.target.value })}
              fullWidth
              autoFocus
            />

            <FormControl fullWidth>
              <InputLabel>{t('editMap.color')}</InputLabel>
              <Select
                value={newResource.boja}
                onChange={(e) => setNewResource({ ...newResource, boja: e.target.value })}
                label={t('editMap.color')}
              >
                {colorOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ 
                        width: 16, 
                        height: 16, 
                        borderRadius: '50%', 
                        backgroundColor: opt.color 
                      }} />
                      {opt.label}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>{t('editMap.size')}</InputLabel>
              <Select
                value={newResource.velicina}
                onChange={(e) => setNewResource({ ...newResource, velicina: e.target.value })}
                label={t('editMap.size')}
              >
                {sizeOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>{t('editMap.shape')}</InputLabel>
              <Select
                value={newResource.oblik}
                onChange={(e) => setNewResource({ ...newResource, oblik: e.target.value })}
                label={t('editMap.shape')}
              >
                {shapeOptions.map(opt => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {newResource.oblik === 'custom' && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  {t('editMap.my_icons')}
                </Typography>
                
                <Button
                  variant="outlined"
                  startIcon={<PhotoLibraryIcon />}
                  onClick={() => openIconLibrary('new')}
                  fullWidth
                  sx={{ py: 1.5 }}
                >
                  {t('editMap.choose_icon_from_library')}
                </Button>

                {newResource.customIcon && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                    <Avatar
                      src={`data:image/png;base64,${newResource.customIcon}`}
                      sx={{ width: 40, height: 40 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {t('editMap.selected_icon')}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setAddDialogOpen(false)}
            startIcon={<CancelIcon />}
          >
            {t('editMap.cancel')}
          </Button>
          <Button 
            onClick={handleSaveNew}
            variant="contained"
            startIcon={<SaveIcon />}
            sx={{
              background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
              }
            }}
          >
            {t('editMap.add')}
          </Button>
        </DialogActions>
      </Dialog>
      
      <IconLibrary
        open={iconLibraryOpen}
        onClose={() => setIconLibraryOpen(false)}
        onSelectIcon={handleIconSelect}
      />
    </Box>
  );
} 