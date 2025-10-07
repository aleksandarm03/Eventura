import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;

// Enum za tipove notifikacija
export const NotificationType = {
    COMMON: 'COMMON',
    IMPORTANT: 'IMPORTANT',
    TICKET_CONFIRMATION: 'TICKET_CONFIRMATION'
};

export const notificationService = {
    // Dohvatanje svih obaveštenja
    async getAllNotifications() {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju obaveštenja');
            }

            return await response.json();
        } catch (error) {
            console.error('Get all notifications error:', error);
            throw error;
        }
    },

    // Dohvatanje obaveštenja za određeni događaj
    async getNotificationsByEventId(eventId) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/event/${eventId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju obaveštenja');
            }

            return await response.json();
        } catch (error) {
            console.error('Get notifications by event ID error:', error);
            throw error;
        }
    },

    // Dohvatanje obaveštenja po ID-u
    async getNotificationById(notificationId) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/${notificationId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju obaveštenja');
            }

            return await response.json();
        } catch (error) {
            console.error('Get notification by ID error:', error);
            throw error;
        }
    },

    // Kreiranje novog obaveštenja
    async createNotification(notificationData) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    eventId: notificationData.eventId,
                    naziv: notificationData.naziv,
                    tip: notificationData.tip,
                    tekst: notificationData.tekst
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri kreiranju obaveštenja');
            }

            return await response.json();
        } catch (error) {
            console.error('Create notification error:', error);
            throw error;
        }
    },

    // Ažuriranje obaveštenja
    async updateNotification(notificationId, notificationData) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/${notificationId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    eventId: notificationData.eventId,
                    naziv: notificationData.naziv,
                    tip: notificationData.tip,
                    tekst: notificationData.tekst
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju obaveštenja');
            }

            return true;
        } catch (error) {
            console.error('Update notification error:', error);
            throw error;
        }
    },

    // Delimično ažuriranje obaveštenja (PATCH)
    async patchNotification(notificationId, updates) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/${notificationId}/update-form`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    naziv: updates.naziv,
                    tip: updates.tip,
                    tekst: updates.tekst
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri ažuriranju obaveštenja');
            }

            return true;
        } catch (error) {
            console.error('Patch notification error:', error);
            throw error;
        }
    },

    // Brisanje obaveštenja
    async deleteNotification(notificationId) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/${notificationId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri brisanju obaveštenja');
            }

            return true;
        } catch (error) {
            console.error('Delete notification error:', error);
            throw error;
        }
    },

    // NOVE METODE ZA TOAST NOTIFIKACIJE

    // Slanje success notifikacije
    async sendSuccessNotification(userId, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-success`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju success notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send success notification error:', error);
            throw error;
        }
    },

    // Slanje error notifikacije
    async sendErrorNotification(userId, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-error`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju error notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send error notification error:', error);
            throw error;
        }
    },

    // Slanje warning notifikacije
    async sendWarningNotification(userId, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-warning`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju warning notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send warning notification error:', error);
            throw error;
        }
    },

    // Slanje info notifikacije
    async sendInfoNotification(userId, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-info`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju info notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send info notification error:', error);
            throw error;
        }
    },

    // Slanje obične SignalR notifikacije
    async sendSignalRNotification(userId, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-signalr`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju SignalR notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send SignalR notification error:', error);
            throw error;
        }
    },

    // Slanje notifikacije više korisnika
    async sendSignalRNotificationToMultiple(userIds, title, message, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-signalr-multiple`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userIds,
                    title,
                    message,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju multiple SignalR notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send multiple SignalR notification error:', error);
            throw error;
        }
    },

    // Slanje custom notifikacije
    async sendCustomNotification(userId, title, message, type, data = null) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Notification/send-custom`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    userId,
                    title,
                    message,
                    type,
                    data
                })
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri slanju custom notifikacije');
            }

            return await response.json();
        } catch (error) {
            console.error('Send custom notification error:', error);
            throw error;
        }
    }
}; 