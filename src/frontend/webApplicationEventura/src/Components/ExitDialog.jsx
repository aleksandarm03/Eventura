import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  useTheme,
  useMediaQuery,
  Slide,
  IconButton,
  Paper,
  alpha
} from '@mui/material';
import {
  WarningRounded,
  CloseRounded,
  ExitToAppRounded,
  StayPrimaryPortraitRounded
} from '@mui/icons-material';

import { useTranslation } from "react-i18next"

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const ModernExitDialog = ({ open, onClose, onConfirm }) => {
  const { t } = useTranslation()

  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      maxWidth="xs"
      fullWidth
      TransitionComponent={Transition}
      PaperProps={{
        sx: {
          borderRadius: fullScreen ? 0 : 4,
          backdropFilter: 'blur(12px)',
          boxShadow: '0 12px 36px rgba(0,0,0,0.12)',
          border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
          overflow: 'hidden',
          backgroundColor: theme.palette.background.paper
        }
      }}
    >
      {/* Header */}
      <Box
        sx={{
          background: `linear-gradient(120deg, ${alpha('#ff0f0f', 0.15)} 0%, ${alpha('#ff0f0f', 0.08)} 100%)`,
          borderBottom: `1px solid ${alpha('#ff0f0f', 0.25)}`,
          p: 2.5,
          position: 'relative'
        }}
      >
        <DialogTitle sx={{ 
          p: 0, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.5,
          color: theme.palette.text.primary
        }}>
          <WarningRounded sx={{ fontSize: 28, color: '#ff0f0f' }} />
          <Typography variant="h6" component="span" fontWeight="700">
            {t("create_event.form.exit-dialog.header")}
          </Typography>
        </DialogTitle>
        
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 12,
            top: 12,
            color: theme.palette.text.secondary,
            '&:hover': {
              backgroundColor: alpha(theme.palette.action.hover, 0.1),
              color: theme.palette.text.primary
            }
          }}
        >
          <CloseRounded />
        </IconButton>
      </Box>

      {/* Content */}
      <DialogContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <Paper 
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              background: alpha(theme.palette.background.default, 0.65),
              border: `1px solid ${alpha(theme.palette.divider, 0.15)}`,
              borderRadius: 3,
              width: '100%',
              transition: 'transform 0.2s, box-shadow 0.2s',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: `0 8px 20px ${alpha('#ff0f0f', 0.15)}`
              }
            }}
          >
            <Typography variant="body1" color="text.primary" sx={{ mb: 1.5 }}>
                {t("create_event.form.exit-dialog.message")}
            </Typography>
          </Paper>

          <Box 
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              gap: 1,
              color: '#ff0f0f',
              mb: 2,
              p: 1.5,
              backgroundColor: alpha('#ff0f0f', 0.07),
              borderRadius: 2,
              border: `1px solid ${alpha('#ff0f0f', 0.12)}`
            }}
          >
            <WarningRounded fontSize="small" />
            <Typography variant="caption" fontWeight="500" color='black'>
                {t("create_event.form.exit-dialog.no-revert")}
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      {/* Actions */}
      <DialogActions sx={{ p: 3, pt: 0, gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Button
          onClick={onClose}
          variant="outlined"
          color="primary"
          sx={{
            borderRadius: 3,
            px: 4,
            py: 1.3,
            fontWeight: 600,
            flex: { xs: 1, sm: 'auto' },
            borderColor: alpha(theme.palette.primary.main, 0.3),
            '&:hover': {
              borderColor: theme.palette.primary.main,
              backgroundColor: alpha(theme.palette.primary.main, 0.08)
            }
          }}
        >
          {t("create_event.form.exit-dialog.stay")}
        </Button>
        <Button
          onClick={onConfirm}
          variant="contained"
          color="error"
          sx={{
            borderRadius: 3,
            px: 4,
            py: 1.3,
            fontWeight: 600,
            boxShadow: `0 4px 16px ${alpha(theme.palette.error.main, 0.25)}`,
            '&:hover': {
              boxShadow: `0 6px 20px ${alpha(theme.palette.error.main, 0.35)}`
            },
            flex: { xs: 1, sm: 'auto' }
          }}
        >
          {t("create_event.form.exit-dialog.leave")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ModernExitDialog;
