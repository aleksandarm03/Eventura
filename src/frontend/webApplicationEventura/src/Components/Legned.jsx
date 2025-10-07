import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { 
  Box, 
  Typography, 
  Paper, 
  Chip, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  Tooltip
} from '@mui/material';
import { 
  FaTimes as CloseIcon,
  FaInfoCircle as InfoIcon,
  FaPalette as PaletteIcon,
  FaListUl as CategoryIcon
} from 'react-icons/fa';
import './styles/Legend.css';

const Legend = ({ markers }) => {
  const { t } = useTranslation();
  const [selectedText, setSelectedText] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const groupedMarkers = markers.reduce((acc, marker) => {
    const text = marker.text || t('legend.unknown');
    const shape = marker.shape || 'default';
    const color = marker.color;

    if (!acc[text]) {
      acc[text] = {
        count: 0,
        colorShapes: {},
        allMarkers: []
      };
    }

    acc[text].count++;
    if (!acc[text].colorShapes[color]) {
      acc[text].colorShapes[color] = new Set();
    }
    acc[text].colorShapes[color].add(shape);
    acc[text].allMarkers.push(marker);

    return acc;
  }, {});

  const legendItems = Object.entries(groupedMarkers).map(([text, data]) => ({
    text,
    count: data.count,
    colorShapes: data.colorShapes,
    allMarkers: data.allMarkers
  }));

  const handleItemClick = (text) => {
    setSelectedText(text);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedText(null);
  };

  if (legendItems.length === 0) return null;

  const renderShape = (shape, color, size = '20px', customIcon = null) => {
    const baseStyle = {
      width: size,
      height: size,
      display: 'inline-block',
      marginRight: '8px',
      backgroundColor: color,
      border: '2px solid #333',
      borderRadius: '2px',
    };

    switch (shape) {
      case 'circle':
        return <Box sx={{ ...baseStyle, borderRadius: '50%' }} />;
      case 'square':
        return <Box sx={{ ...baseStyle }} />;
      case 'triangle':
        return (
          <Box sx={{
            width: 0,
            height: 0,
            backgroundColor: 'transparent',
            borderLeft: `${parseInt(size) / 2}px solid transparent`,
            borderRight: `${parseInt(size) / 2}px solid transparent`,
            borderBottom: `${size} solid ${color}`,
            marginRight: '8px',
          }} />
        );
      case 'star':
        return (
          <Box sx={{ ...baseStyle, position: 'relative', backgroundColor: 'transparent' }}>
            <Box sx={{
              position: 'absolute',
              width: size,
              height: size,
              backgroundColor: color,
              clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
            }} />
          </Box>
        );
      case 'custom':
        return customIcon ? (
          <Avatar
            src={`data:image/png;base64,${customIcon}`}
            sx={{ width: size, height: size, marginRight: '8px' }}
          />
        ) : (
          <Box sx={{ ...baseStyle, backgroundColor: '#ccc' }} />
        );
      default:
        return (
          <Box sx={{ width: size, height: size, position: 'relative', marginRight: '8px' }}>
            <Box sx={{
              width: size,
              height: size,
              backgroundImage: `url(https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png)`,
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
            }} />
          </Box>
        );
    }
  };

  const getColorName = (color) => {
    const colorMap = {
      'red': t('editMap.color_options.red'),
      'blue': t('editMap.color_options.blue'), 
      'green': t('editMap.color_options.green'),
      'orange': t('editMap.color_options.orange'),
      'yellow': t('editMap.color_options.yellow')
    };
    return colorMap[color] || color;
  };

  const getShapeName = (shape) => {
    const shapeMap = {
      'default': t('editMap.shape_options.default'),
      'circle': t('editMap.shape_options.circle'),
      'square': t('editMap.shape_options.square'),
      'star': t('editMap.shape_options.star'),
      'triangle': t('editMap.shape_options.triangle'),
      'custom': t('editMap.custom_icon')
    };
    return shapeMap[shape] || shape;
  };

  return (
    <Paper 
        elevation={3}
        sx={{
            position: 'absolute',
            bottom: 20,
            right: 20,
            zIndex: 800,
            maxWidth: 280,
            maxHeight: '60vh',
            overflow: 'auto',
            borderRadius: 2,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
        }}
    >
        <Box sx={{ p: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <CategoryIcon sx={{ color: '#667eea', fontSize: 18 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#1a1a1a', fontSize: '0.9rem' }}>
                    {t('legend.title')}
                </Typography>
                <Chip 
                    label={legendItems.length} 
                    size="small" 
                    color="primary"
                    sx={{ ml: 'auto', fontSize: '0.7rem' }}
                />
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {legendItems.map((item) => (
                    <Paper
            key={item.text}
                        elevation={1}
                        sx={{
                            p: 1,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            '&:hover': {
                                elevation: 2,
                                transform: 'translateY(-1px)',
                                backgroundColor: '#f8fafc'
                            }
                        }}
            onClick={() => handleItemClick(item.text)}
          >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.3 }}>
              {Object.entries(item.colorShapes).map(([color, shapes], i) => (
                                    <Box key={i} sx={{ display: 'flex', gap: 0.3 }}>
                                        {Array.from(shapes).map((shape, j) => {
                                            // Pronađi customIcon za ovaj shape i color
                                            const markerWithCustomIcon = item.allMarkers.find(m => 
                                                m.shape === shape && m.color === color && m.customIcon
                                            );
                                            const customIcon = markerWithCustomIcon?.customIcon;
                                            
                                            return (
                                                <Box key={`${i}-${j}`}>
                                                    {renderShape(shape, color, '12px', customIcon)}
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                        
                        <Typography variant="caption" sx={{ fontWeight: 600, color: '#1a1a1a', display: 'block', mb: 0.3 }}>
                            {item.text}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                            <Chip 
                                label={`${item.count} ${item.count !== 1 ? t('legend.markers') : t('legend.marker')}`}
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: '0.6rem', height: 20 }}
                            />
                            {Object.keys(item.colorShapes).length > 1 && (
                                <Chip 
                                    label={`${Object.keys(item.colorShapes).length} ${t('legend.colors')}`}
                                    size="small"
                                    variant="outlined"
                                    color="secondary"
                                    sx={{ fontSize: '0.6rem', height: 20 }}
                                />
                            )}
                        </Box>
                    </Paper>
                ))}
            </Box>
        </Box>

      <Dialog 
        open={showModal} 
        onClose={closeModal}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
          color: 'white'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <InfoIcon />
              <Typography variant="h6">
                {selectedText}
              </Typography>
            </Box>
            <IconButton onClick={closeModal} sx={{ color: 'white' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {groupedMarkers[selectedText]?.count} {groupedMarkers[selectedText]?.count !== 1 ? t('legend.markers') : t('legend.marker')} {t('legend.in_this_category')}
            </Typography>
          </Box>
          
          <List>
            {groupedMarkers[selectedText]?.allMarkers.map((marker, index) => (
              <React.Fragment key={index}>
                <ListItem sx={{ px: 0 }}>
                  <ListItemIcon>
                    {renderShape(marker.shape || 'default', marker.color, '24px', marker.customIcon)}
                  </ListItemIcon>
                  <ListItemText
                    primary={marker.text || t('legend.unknown')}
                    secondary={`${t('legend.color')}: ${getColorName(marker.color)} | ${t('legend.shape')}: ${getShapeName(marker.shape || 'default')}${marker.size ? ` | ${t('legend.size')}: ${marker.size}` : ''}`}
                  />
                </ListItem>
                {index < groupedMarkers[selectedText].allMarkers.length - 1 && (
                  <Divider />
                )}
              </React.Fragment>
            ))}
          </List>
        </DialogContent>
        
        <DialogActions sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip 
              label={`${t('legend.total')}: ${groupedMarkers[selectedText]?.count} ${groupedMarkers[selectedText]?.count !== 1 ? t('legend.markers') : t('legend.marker')}`}
              color="primary"
              variant="outlined"
            />
            {Object.keys(groupedMarkers[selectedText]?.colorShapes || {}).length > 1 && (
              <Chip 
                label={`${Object.keys(groupedMarkers[selectedText]?.colorShapes || {}).length} ${t('legend.different_colors')}`}
                color="secondary"
                variant="outlined"
              />
            )}
          </Box>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

Legend.propTypes = {
  markers: PropTypes.arrayOf(
    PropTypes.shape({
      color: PropTypes.string.isRequired,
      text: PropTypes.string,
      shape: PropTypes.string,
      size: PropTypes.string,
      customIcon: PropTypes.string,
    })
  ).isRequired,
};

export default Legend;
