import React, { useState, useEffect } from 'react';
import { notificationService, NotificationType } from '../../../services/notificationService';
import { 
  Snackbar, 
  Alert, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogContentText, 
  DialogActions, 
  Button 
} from '@mui/material';
import { 
  FaExclamationTriangle as WarningIcon, 
  FaTrash as DeleteIcon 
} from 'react-icons/fa';
import LocationLoader from '../../../Components/LocationLoader';

import { useTranslation } from "react-i18next"

import styles from '../styles/NotificationTab.module.css';

// Komponenta za prikazivanje teksta sa mogućnošću proširenja
const ExpandableText = ({ text, maxLength = 150, className }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { t } = useTranslation();
  
  if (!text || text.length <= maxLength) {
    return <div className={className}>{text}</div>;
  }

  const displayText = isExpanded ? text : text.substring(0, maxLength) + '...';
  
  return (
    <div className={`${className} ${styles.expandableText}`}>
      {displayText}
      <button
        className={styles.expandButton}
        onClick={() => setIsExpanded(!isExpanded)}
        type="button"
      >
        {isExpanded ? t('edit-event.notifications.history.collapse') : t('edit-event.notifications.history.expand')}
      </button>
    </div>
  );
};

const NotificationTab = ({ event }) => {
  const { t } = useTranslation()
  
  // Funkcija za proveru da li je događaj završen
  const isEventFinished = () => {
    // PRVO proveri da li je događaj draft - ako jeste, nikad nije završen
    if (!event?.objavljeno) {
      return false; // Draft događaji nikad nisu završeni
    }
    
    // Tek onda proveri datum završetka za objavljene događaje
    if (!event?.datumDo) return false;
    
    const endDate = new Date(event.datumDo);
    const today = new Date();
    
    // Resetuj vreme na 00:00:00 za tačno poređenje datuma
    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);
    
    return endDate < today;
  };

  const [form, setForm] = useState({
    naziv: '',
    tip: NotificationType.COMMON,
    tekst: ''
  });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingNotification, setEditingNotification] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [readCounts, setReadCounts] = useState({});

  // Snackbar state
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
    duration: 4000
  });

  // State za tooltip notifikaciju kada se dostigne maksimalan broj karaktera
  const [showLimitTooltip, setShowLimitTooltip] = useState(false);

  // Delete dialog state
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    notification: null
  });

  // Dohvati obaveštenja za događaj
  useEffect(() => {
    if (event?.id) {
      fetchNotifications();
    }
  }, [event?.id]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotificationsByEventId(event.id);

      // Normalizuj tip notifikacije (backend vraća enum kao broj; frontend koristi string)
      const normalizeTip = (tip) => {
        if (tip === NotificationType.COMMON || tip === NotificationType.IMPORTANT || tip === NotificationType.TICKET_CONFIRMATION) return tip;
        if (tip === 0 || tip === '0') return NotificationType.COMMON;
        if (tip === 1 || tip === '1') return NotificationType.IMPORTANT;
        if (tip === 2 || tip === '2') return NotificationType.TICKET_CONFIRMATION;
        return NotificationType.COMMON;
      };

      const normalized = (data || []).map(n => ({ ...n, tip: normalizeTip(n.tip) }));
      setNotifications(normalized);
      
      // Koristi ReadCount direktno iz notifikacije
      const counts = {};
      for (const notification of (data || [])) {
        counts[notification.id] = notification.readCount || 0;
      }
      setReadCounts(counts);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      showSnackbar(`${t('edit-event.notifications.snackbar.loading-error')}: ${err.message}`, 'error', 6000);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Funkcija za prikaz tooltip-a kada se dostigne maksimalan broj karaktera
  const handleKeyDown = (e, maxLength) => {
    if (e.target.value.length >= maxLength && e.key !== 'Backspace' && e.key !== 'Delete') {
      setShowLimitTooltip(true);
      setTimeout(() => setShowLimitTooltip(false), 2000);
    }
  };

  // Funkcija za prikazivanje snackbar-a sa različitim vremenima trajanja
  // - Success poruke: 3 sekunde (kratke, korisnik brzo vidi uspeh)
  // - Error poruke: 6 sekundi (duže, korisnik ima vremena da pročita grešku)
  // - Info poruke: 4 sekunde (default vrednost)
  const showSnackbar = (message, severity = 'success', duration = 4000) => {
    setSnackbar({
      open: true,
      message,
      severity,
      duration
    });
  };

  const handleSend = async () => {
    if (!form.naziv.trim() || !form.tekst.trim()) return;

    try {
      setLoading(true);

      const notificationData = {
        eventId: event.id,
        naziv: form.naziv,
        tip: form.tip,
        tekst: form.tekst
      };

      await notificationService.createNotification(notificationData);
      
      // Osveži listu obaveštenja
      await fetchNotifications();
      
      // Resetuj formu
      setForm({ naziv: '', tip: NotificationType.COMMON, tekst: '' });
      
      // Prikaži snackbar
      showSnackbar(t('edit-event.notifications.snackbar.not-succesful-send'), 'success', 3000);
    } catch (err) {
      console.error('Error sending notification:', err);
      showSnackbar(`${t('edit-event.notifications.snackbar.error')}: ${err.message}`, 'error', 6000);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (notification) => {
    setEditingNotification(notification);
    setForm({
      naziv: notification.naziv,
      tip: notification.tip,
      tekst: notification.tekst
    });
    setIsEditing(true);
  };

  const handleUpdate = async () => {
    if (!form.naziv.trim() || !form.tekst.trim()) return;

    try {
      setLoading(true);

      const updates = {
        naziv: form.naziv,
        tip: form.tip,
        tekst: form.tekst
      };

      await notificationService.patchNotification(editingNotification.id, updates);
      
      // Osveži listu obaveštenja
      await fetchNotifications();
      
      // Resetuj formu i editing stanje
      setForm({ naziv: '', tip: NotificationType.COMMON, tekst: '' });
      setEditingNotification(null);
      setIsEditing(false);
      
      // Prikaži snackbar
      showSnackbar(t('edit-event.notifications.snackbar.not-succesful-update'), 'success', 3000);
    } catch (err) {
      console.error('Error updating notification:', err);
      showSnackbar(`${t('edit-event.notifications.snackbar.error')}: ${err.message}`, 'error', 6000);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setForm({ naziv: '', tip: NotificationType.COMMON, tekst: '' });
    setEditingNotification(null);
    setIsEditing(false);
  };

  const handleDelete = async (notificationId) => {
    try {
      setLoading(true);

      await notificationService.deleteNotification(notificationId);
      
      // Osveži listu obaveštenja
      await fetchNotifications();
      
      // Zatvori dialog
      setDeleteDialog({ open: false, notification: null });
      
      // Prikaži snackbar
      showSnackbar(t('edit-event.notifications.snackbar.not-succesful-deleted'), 'success', 3000);
    } catch (err) {
      console.error('Error deleting notification:', err);
      showSnackbar(`${t('edit-event.notifications.snackbar.error')}: ${err.message}`, 'error', 6000);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (notification) => {
    setDeleteDialog({
      open: true,
      notification: notification
    });
  };

  const handleDeleteCancel = () => {
    setDeleteDialog({ open: false, notification: null });
  };

  const handleDeleteConfirm = () => {
    if (deleteDialog.notification) {
      handleDelete(deleteDialog.notification.id);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('sr-RS', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTypeLabel = (tip) => {
    if (tip === NotificationType.COMMON) return t('edit-event.notifications.new-msg.msg-type.message');
    if (tip === NotificationType.IMPORTANT) return t('edit-event.notifications.new-msg.msg-type.important');
    if (tip === NotificationType.TICKET_CONFIRMATION) return 'Potvrda kupovine karte';
    return t('edit-event.notifications.new-msg.msg-type.message');
  };

  const getTypeClass = (tip) => {
    if (tip === NotificationType.IMPORTANT) return styles.importantType;
    if (tip === NotificationType.TICKET_CONFIRMATION) return styles.normalType; // Koristi istu klasu kao COMMON
    return styles.normalType;
  };

  return (
    <div className={styles.blogContainer}>
      <div className={styles.headerSection}>
        <h1 className={styles.headerTitle}>{t('edit-event.notifications.main-header')}</h1>
        <p className={styles.headerSubtitle}>
          {t('edit-event.notifications.header-desc')}
        </p>
      </div>

      <div className={styles.grid}>
        {/* Leva strana - forma */}
        <div className={styles.leftCard}>
          <h2 className={styles.sectionTitle}>
            {isEditing ? t('edit-event.notifications.edit-message') : t('edit-event.notifications.new-message')}
          </h2>
          <div className={styles.formGroup}>
            <label className={styles.label}>{t('edit-event.notifications.new-msg.msg-name.label')}</label>
            <input
              className={styles.input}
              name="naziv"
              value={form.naziv}
              onChange={handleChange}
              onKeyDown={(e) => handleKeyDown(e, 100)}
              maxLength={100}
              placeholder={t('edit-event.notifications.new-msg.msg-name.placeholder')}
            />
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>{t('edit-event.notifications.new-msg.msg-type.label')}</label>
            <select
              className={styles.select}
              name="tip"
              value={form.tip}
              onChange={handleChange}
            >
              <option value={NotificationType.COMMON}>{t('edit-event.notifications.new-msg.msg-type.message')}</option>
              <option value={NotificationType.IMPORTANT}>{t('edit-event.notifications.new-msg.msg-type.important')}</option>
              {/* TICKET_CONFIRMATION se ne prikazuje jer se kreira automatski */}
            </select>
          </div>
          <div className={styles.formGroup}>
            <label className={styles.label}>{t('edit-event.notifications.new-msg.msg-text.label')}</label>
            <textarea
              className={styles.textarea}
              name="tekst"
              value={form.tekst}
              onChange={handleChange}
              onKeyDown={(e) => handleKeyDown(e, 500)}
              rows={5}
              maxLength={500}
              placeholder={t('edit-event.notifications.new-msg.msg-text.placeholder')}
            />
          </div>
          <div className={styles.buttonGroup}>
            <button
              className={styles.sendButton}
              onClick={isEditing ? handleUpdate : handleSend}
              disabled={!form.naziv.trim() || !form.tekst.trim() || loading || isEventFinished()}
            >
              {loading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <LocationLoader size="small" />
                  <span>Učitavanje...</span>
                </div>
              ) : (isEditing ? t('edit-event.notifications.new-msg.edit-btn') : t('edit-event.notifications.new-msg.send-btn'))}
            </button>
            {isEditing && (
              <button
                className={styles.cancelButton}
                onClick={handleCancel}
                disabled={loading}
              >
                {t('edit-event.notifications.new-msg.cancel')}
              </button>
            )}
          </div>
        </div>

        {/* Desna strana - istorija */}
        <div className={styles.rightCard}>
          <h2 className={styles.sectionTitle}>{t('edit-event.notifications.history.header')}</h2>
          <div className={styles.historyList}>
            {loading ? (
              <div className={styles.loadingMessage}>{t('edit-event.notifications.history.loading')}</div>
            ) : notifications.length === 0 ? (
              <div className={styles.emptyHistory}>{t('edit-event.notifications.history.no-notifications')}</div>
            ) : (
              notifications.map((notification) => (
                <div key={notification.id} className={styles.messageCard}>
                  <div className={styles.messageHeader}>
                    <span className={styles.messageTitle}>{notification.naziv}</span>
                    <div className={styles.messageActions}>
                      <span className={getTypeClass(notification.tip)}>
                        {getTypeLabel(notification.tip)}
                      </span>
                      <button
                        className={styles.editButton}
                        onClick={() => handleEdit(notification)}
                        disabled={isEventFinished()}
                        style={{
                          opacity: isEventFinished() ? 0.5 : 1,
                          cursor: isEventFinished() ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                      </button>
                      <button
                        className={styles.deleteButton}
                        onClick={() => handleDeleteClick(notification)}
                        disabled={isEventFinished()}
                        style={{
                          opacity: isEventFinished() ? 0.5 : 1,
                          cursor: isEventFinished() ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className={styles.messageText}>
                    <ExpandableText text={notification.tekst} maxLength={150} />
                  </div>
                  <div className={styles.messageFooter}>
                    {formatDate(notification.datumSlanja)}
                    <span className={styles.readCount}>
                      {readCounts[notification.id] || 0} {t('edit-event.notifications.history.read')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={handleDeleteCancel}
        className="delete-dialog"
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle className="delete-dialog-title">
          <WarningIcon className="warning-icon" />
          {t('edit-event.notifications.deleting.confirm')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {t('edit-event.notifications.deleting.are-you-sure')}{' '}
            <strong>{deleteDialog.notification?.naziv}</strong>?
            <br />
              {t('edit-event.notifications.deleting.no-revert')}
          </DialogContentText>
        </DialogContent>
        <DialogActions className="delete-dialog-actions">
          <Button 
            onClick={handleDeleteCancel}
            className="cancel-delete-button"
          >
            {t('edit-event.notifications.deleting.cancel')}
          </Button>
          <Button 
            onClick={handleDeleteConfirm}
            variant="contained"
            className="confirm-delete-button"
            startIcon={<DeleteIcon />}
            disabled={loading}
          >
            {loading ? t('edit-event.notifications.deleting.deleting') : t('edit-event.notifications.deleting.delete')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Tooltip notifikacija za maksimalan broj karaktera */}
      <Snackbar
        open={showLimitTooltip}
        autoHideDuration={2000}
        onClose={() => setShowLimitTooltip(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert onClose={() => setShowLimitTooltip(false)} severity="info" sx={{ width: '100%' }}>
          {t('edit-event.notifications.snackbar.max-text-input')}
        </Alert>
      </Snackbar>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={snackbar.duration}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default NotificationTab; 