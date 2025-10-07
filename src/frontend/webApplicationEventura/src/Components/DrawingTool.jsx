import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Box, Typography, IconButton, Tooltip } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import UndoIcon from '@mui/icons-material/Undo';
import ClearAllIcon from '@mui/icons-material/ClearAll';

const DrawingTool = ({ 
  isDrawing, 
  onStartDrawing, 
  onStopDrawing, 
  drawnLinesCount = 0,
  currentLineLength = 0,
  onUndo,
  onClearAll 
}) => {
  const { t } = useTranslation();
  return (
    <Box sx={{ p: 2, borderBottom: '1px solid #e2e8f0' }}>
      <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <EditIcon />
        {t('drawingTool.title')}
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button
          variant="contained"
          onClick={onStartDrawing}
          disabled={isDrawing}
          fullWidth
          sx={{
            background: 'linear-gradient(45deg, #667eea 0%, #764ba2 100%)',
            '&:hover': {
              background: 'linear-gradient(45deg, #5a6fd8 0%, #6a4190 100%)'
            },
            '&:disabled': {
              background: '#e5e7eb',
              color: '#9ca3af'
            },
            fontWeight: 600
          }}
        >
          {t('drawingTool.start_drawing')}
        </Button>
        
        <Button
          variant="outlined"
          onClick={onStopDrawing}
          disabled={!isDrawing}
          fullWidth
          sx={{
            borderColor: '#f59e0b',
            color: '#f59e0b',
            '&:hover': {
              borderColor: '#d97706',
              backgroundColor: '#fef3c7'
            },
            '&:disabled': {
              borderColor: '#e5e7eb',
              color: '#9ca3af'
            },
            fontWeight: 600
          }}
        >
          {t('drawingTool.finish_drawing')}
        </Button>
        
        {/* Undo i Clear dugmad */}
        <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
          <Tooltip title={t('drawingTool.undo_tooltip')}>
            <span style={{ flex: 1 }}>
              <Button
                variant="outlined"
                onClick={onUndo}
                disabled={!isDrawing || currentLineLength === 0}
                fullWidth
                startIcon={<UndoIcon />}
                size="small"
                sx={{
                  borderColor: '#6366f1',
                  color: '#6366f1',
                  '&:hover': {
                    borderColor: '#4f46e5',
                    backgroundColor: '#f0f9ff'
                  },
                  '&:disabled': {
                    borderColor: '#e5e7eb',
                    color: '#9ca3af'
                  }
                }}
              >
                {t('drawingTool.undo')}
              </Button>
            </span>
          </Tooltip>
          
          <Tooltip title={t('drawingTool.clear_all_tooltip')}>
            <span style={{ flex: 1 }}>
              <Button
                variant="outlined"
                onClick={onClearAll}
                disabled={drawnLinesCount === 0 && currentLineLength === 0}
                fullWidth
                startIcon={<ClearAllIcon />}
                size="small"
                sx={{
                  borderColor: '#ef4444',
                  color: '#ef4444',
                  '&:hover': {
                    borderColor: '#dc2626',
                    backgroundColor: '#fef2f2'
                  },
                  '&:disabled': {
                    borderColor: '#e5e7eb',
                    color: '#9ca3af'
                  }
                }}
              >
                {t('drawingTool.clear_all')}
              </Button>
            </span>
          </Tooltip>
        </Box>
        
        {isDrawing && (
          <Box sx={{ mt: 2, p: 2, backgroundColor: '#f8fafc', borderRadius: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 1 }}>
              {t('drawingTool.instructions')}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', display: 'block', mt: 0.5 }}>
              {t('drawingTool.shortcuts')}
            </Typography>
          </Box>
        )}
        
        {!isDrawing && drawnLinesCount > 0 && (
          <Typography variant="body2" color="success.main" sx={{ textAlign: 'center', mt: 1, fontWeight: 600 }}>
            {t('drawingTool.boundaries_drawn', { count: drawnLinesCount })}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default DrawingTool; 