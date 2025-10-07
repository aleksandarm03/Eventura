import React, { useState, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import CustomToast from './CustomToast';

const ToastManager = () => {
    const [toasts, setToasts] = useState([]);
    const navigation = useNavigation();

    const showToast = useCallback(({ title, message, type = 'info', duration = 2000 }) => {
        const id = Date.now() + Math.random();
        const newToast = {
            id,
            title,
            message,
            type,
            duration,
            visible: true
        };

        setToasts(prev => [...prev, newToast]);

        // Automatski ukloni toast nakon duration
        setTimeout(() => {
            removeToast(id);
        }, duration);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(toast => toast.id !== id));
    }, []);

    const hideToast = useCallback((id) => {
        setToasts(prev =>
            prev.map(toast =>
                toast.id === id ? { ...toast, visible: false } : toast
            )
        );
    }, []);

    // Globalno dostupna funkcija
    if (typeof global !== 'undefined') {
        global.showToast = showToast;
    }

    // Klik na toast vodi na NotificationsScreen
    const handleToastPress = () => {
        navigation.navigate('NotificationsScreen', { tab: 'unread' });
    };

    return (
        <>
            {toasts.map((toast) => (
                <CustomToast
                    key={toast.id}
                    visible={toast.visible}
                    title={toast.title}
                    message={toast.message}
                    type={toast.type}
                    duration={toast.duration}
                    onClose={() => removeToast(toast.id)}
                    onPress={handleToastPress} // Dodali smo ovo
                />
            ))}
        </>
    );
};

export default ToastManager;
