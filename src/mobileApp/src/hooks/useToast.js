import { useCallback } from 'react';

const useToast = () => {
    const showToast = useCallback(({ title, message, type = 'info', duration = 4000 }) => {
        if (typeof global !== 'undefined' && global.showToast) {
            global.showToast({
                title,
                message,
                type,
                duration
            });
        } else {
            console.warn('Toast manager not available');
        }
    }, []);

    const showSuccess = useCallback((title, message, duration = 4000) => {
        showToast({ title, message, type: 'success', duration });
    }, [showToast]);

    const showError = useCallback((title, message, duration = 5000) => {
        showToast({ title, message, type: 'error', duration });
    }, [showToast]);

    const showWarning = useCallback((title, message, duration = 4000) => {
        showToast({ title, message, type: 'warning', duration });
    }, [showToast]);

    const showInfo = useCallback((title, message, duration = 4000) => {
        showToast({ title, message, type: 'info', duration });
    }, [showToast]);

    const showTicketConfirmation = useCallback((title, message, duration = 5000) => {
        showToast({ title, message, type: 'ticket_confirmation', duration });
    }, [showToast]);

    const showEventReminder = useCallback((title, message, duration = 4000) => {
        showToast({ title, message, type: 'event_reminder', duration });
    }, [showToast]);

    const showEventUpdate = useCallback((title, message, duration = 4000) => {
        showToast({ title, message, type: 'event_update', duration });
    }, [showToast]);

    const showCustom = useCallback((title, message, type = 'info', duration = 4000) => {
        showToast({ title, message, type, duration });
    }, [showToast]);

    return {
        showToast,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        showTicketConfirmation,
        showEventReminder,
        showEventUpdate,
        showCustom
    };
};

export default useToast; 