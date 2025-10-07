import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import config from '../config';
import i18n from '../i18n/i18n';

// Custom logger koji filtrira očekivane greške
const customLogger = {
    log: (logLevel, message) => {
        // Filtriramo očekivane greške
        if (message && typeof message === 'string' && 
            (message.includes('Connection disconnected with error') || 
             message.includes('Server returned an error on close'))) {
            return; // Ne logujemo očekivane greške
        }
        
        // Logujemo sve ostalo
        if (logLevel >= LogLevel.Warning) {
            console.log(`SignalR: ${message}`);
        }
    }
};

class SignalRService {
    constructor() {
        this.connection = null;
        this.isConnected = false;
        this.listeners = new Map();
    }

    async connect(token) {
        // Provera validnog tokena
        if (!token) {
            console.log('SignalR: No token provided');
            return;
        }

        // Ako je konekcija već aktivna, ne radimo ništa
        if (this.connection && this.isConnected && this.connection.state === 'Connected') {
            return;
        }

        try {
            // Prekini postojeću konekciju ako postoji
            if (this.connection) {
                try {
                    await this.connection.stop();
                    await new Promise(resolve => setTimeout(resolve, 1000)); // Čekamo 1s između reconnect-a
                } catch (error) {
                    console.log('SignalR: Error stopping existing connection:', error.message);
                }
                this.connection = null;
            }

            this.connection = new HubConnectionBuilder()
                .withUrl(`${config.BASE_URL}/notificationHub`, {
                    accessTokenFactory: () => token
                })
                .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
                .configureLogging(customLogger)
                .build();

            this.setupEventHandlers();
            console.log('Starting SignalR connection...');
            await this.connection.start();
            this.isConnected = true;
            console.log('SignalR connected successfully');
            
        } catch (error) {
            // Logujemo detaljnije informacije o grešci
            console.log('SignalR connection failed:', {
                message: error.message,
                stack: error.stack,
                connectionState: this.connection?.state
            });
            this.isConnected = false;
            this.connection = null;
            
            // Pokušaj reconnect nakon 5 sekundi
            setTimeout(() => {
                if (!this.isConnected) {
                    this.connect(token).catch(() => {
                        // Ignorišemo grešku pri ponovnom pokušaju
                    });
                }
            }, 5000);
        }
    }

    setupEventHandlers() {
        this.connection.on('ReceiveNotification', (notification) => {
            this.notifyListeners('notification', notification);
            this.showNotificationAlert(notification);
        });

        this.connection.on('ReceiveEventNotification', (notification) => {
            this.notifyListeners('eventNotification', notification);
            this.showNotificationAlert(notification);
        });

        this.connection.onclose((error) => {
            // Ne logujemo error jer je očekivano kada aplikacija ide u pozadinu
            console.log('SignalR connection closed');
            this.isConnected = false;
            this.connection = null;
        });

        this.connection.onreconnecting((error) => {
            console.log('SignalR reconnecting...', error ? `Error: ${error.message}` : '');
            this.isConnected = false;
            // Notify listeners about reconnection attempt
            this.notifyListeners('reconnecting', { error: error?.message });
        });

        this.connection.onreconnected(async (connectionId) => {
            console.log('SignalR reconnected:', connectionId);
            this.isConnected = true;
            
            try {
                // Nakon reconnection-a, pokušaj da se pridružiš pending grupama
                await this.processPendingGroupJoins();
                
                // Notify listeners o reconnection-u
                this.notifyListeners('reconnected', { connectionId });
            } catch (error) {
                console.log('SignalR: Error in reconnection handling:', error.message);
                // Pokušaj ponovo da se pridružiš grupama nakon 3 sekunde
                setTimeout(() => this.processPendingGroupJoins(), 3000);
            }
        });
    }

    showNotificationAlert(notification) {
        try {
            // Koristi custom toast umesto Alert-a
            if (typeof global !== 'undefined' && global.showToast) {
                const type = this.getNotificationType(notification);
                const translatedNotification = this.translateNotification(notification);
                
                global.showToast({
                    title: translatedNotification.title,
                    message: translatedNotification.message,
                    type: type,
                    duration: 5000
                });
            } else {
                console.log('Toast notification not available');
            }
        } catch (error) {
            console.log('Error showing notification:', error.message);
        }
    }

    
    translateNotification(notification) {
        const type = this.getNotificationType(notification);
        const currentLanguage = i18n.language || 'srpski';
        
        console.log('Translating notification:', {
            notification,
            type,
            currentLanguage,
            i18nReady: i18n.isInitialized,
            i18nLanguage: i18n.language
        });
        
        // Ako je notifikacija već prevedena ili nema potrebe za prevodom, vrati originalnu
        if (notification.isTranslated) {
            return {
                title: notification.title || i18n.t('notifications.signalR.info.title'),
                message: notification.message || i18n.t('notifications.signalR.info.message')
            };
        }
        
        // Prevedi notifikaciju na osnovu tipa
        switch (type) {
            case 'ticket_confirmation':
                const quantity = notification.quantity || 1;
                const ticketText = this.getTicketText(quantity);
                const eventTitle = notification.eventTitle || 'Događaj';
                
                console.log('Ticket confirmation notification data:', {
                    quantity,
                    ticketText,
                    eventTitle,
                    notification
                });
                
                let translatedTitle, translatedMessage;
                
                try {
                    if (i18n.isInitialized) {
                        translatedTitle = i18n.t('notifications.signalR.ticketConfirmation.title');
                        translatedMessage = i18n.t('notifications.signalR.ticketConfirmation.message', {
                            quantity: quantity,
                            ticketText: ticketText,
                            eventTitle: eventTitle
                        });
                        
                        // Proveri da li se prevod izvršio pravilno
                        if (translatedMessage.includes('{quantity}') || translatedMessage.includes('{ticketText}') || translatedMessage.includes('{eventTitle}')) {
                            console.log('i18n translation failed, using fallback');
                            throw new Error('i18n translation failed');
                        }
                    } else {
                        throw new Error('i18n not initialized');
                    }
                } catch (error) {
                    console.log('Using fallback translation due to error:', error.message);
                    // Fallback ako i18n nije inicijalizovan ili prevod ne radi
                    if (currentLanguage === 'engleski') {
                        translatedTitle = 'Purchase Confirmation';
                        translatedMessage = `You have successfully purchased ${quantity} ${ticketText} for event '${eventTitle}'`;
                    } else {
                        translatedTitle = 'Potvrda o kupovini';
                        translatedMessage = `Uspešno ste kupili ${quantity} ${ticketText} za događaj '${eventTitle}'`;
                    }
                }
                
                console.log('Translated notification:', {
                    title: translatedTitle,
                    message: translatedMessage,
                    i18nInitialized: i18n.isInitialized
                });
                
                return {
                    title: translatedTitle,
                    message: translatedMessage
                };
            case 'event_reminder':
                return {
                    title: i18n.t('notifications.signalR.eventReminder.title'),
                    message: i18n.t('notifications.signalR.eventReminder.message', {
                        eventTitle: notification.eventTitle || 'Događaj'
                    })
                };
            case 'event_update':
                return {
                    title: i18n.t('notifications.signalR.eventUpdate.title'),
                    message: i18n.t('notifications.signalR.eventUpdate.message', {
                        eventTitle: notification.eventTitle || 'Događaj',
                        updateMessage: notification.updateMessage || 'Ažuriranje'
                    })
                };
            case 'success':
                return {
                    title: i18n.t('notifications.signalR.success.title'),
                    message: i18n.t('notifications.signalR.success.message')
                };
            case 'error':
                return {
                    title: i18n.t('notifications.signalR.error.title'),
                    message: i18n.t('notifications.signalR.error.message')
                };
            case 'warning':
                return {
                    title: i18n.t('notifications.signalR.warning.title'),
                    message: i18n.t('notifications.signalR.warning.message')
                };
            default:
                return {
                    title: i18n.t('notifications.signalR.info.title'),
                    message: i18n.t('notifications.signalR.info.message')
                };
        }
    }

    getTicketText(quantity) {
        if (quantity === 1) {
            return i18n.t('notifications.signalR.ticketText.single');
        }
        return i18n.t('notifications.signalR.ticketText.multiple');
    }

    getNotificationType(notification) {
        // Prvo proveri da li je tip eksplicitno definisan u notifikaciji
        if (notification.type) {
            return notification.type;
        }
        
        // Odredi tip notifikacije na osnovu sadržaja
        const title = notification.title?.toLowerCase() || '';
        const message = notification.message?.toLowerCase() || '';
        
        if (title.includes('karta') || title.includes('ticket') || message.includes('karta') || message.includes('ticket')) {
            return 'ticket_confirmation';
        }
        if (title.includes('podsetnik') || title.includes('reminder') || message.includes('podsetnik') || message.includes('reminder')) {
            return 'event_reminder';
        }
        if (title.includes('ažuriranje') || title.includes('update') || message.includes('ažuriranje') || message.includes('update')) {
            return 'event_update';
        }
        if (title.includes('greška') || title.includes('error') || message.includes('greška') || message.includes('error')) {
            return 'error';
        }
        if (title.includes('uspešno') || title.includes('success') || message.includes('uspešno') || message.includes('success')) {
            return 'success';
        }
        if (title.includes('upozorenje') || title.includes('warning') || message.includes('upozorenje') || message.includes('warning')) {
            return 'warning';
        }
        
        return 'info';
    }

    // Procesiranje pending join zahteva
    async processPendingGroupJoins() {
        if (!this.pendingGroupJoins?.length) {
            return;
        }

        if (!this.connection || this.connection.state !== 'Connected') {
            console.log('SignalR: Cannot process pending joins - connection not ready');
            return;
        }

        const failedJoins = [];
        
        for (const userId of this.pendingGroupJoins) {
            try {
                await this.connection.invoke('JoinUserGroup', userId);
                console.log(`Successfully joined group for userId ${userId}`);
            } catch (error) {
                console.log(`Failed to join user group for userId ${userId}:`, error.message);
                failedJoins.push(userId);
            }
        }
        
        // Ažuriraj pending listu samo sa neuspelim pokušajima
        this.pendingGroupJoins = failedJoins;

        // Ako ima neuspelih, planiraj ponovni pokušaj
        if (failedJoins.length > 0) {
            setTimeout(() => this.processPendingGroupJoins(), 5000);
        }
    }

    async joinUserGroup(userId) {
        
        // Proveri da li je konekcija aktivna
        if (!this.connection || this.connection.state !== 'Connected') {
            if (!this.pendingGroupJoins) {
                this.pendingGroupJoins = [];
            }
            this.pendingGroupJoins.push(userId);
            return;
        }

        try {
            await this.connection.invoke('JoinUserGroup', userId);
        } catch (error) {
            // Dodaj u pending listu za kasniji pokušaj
            if (!this.pendingGroupJoins) {
                this.pendingGroupJoins = [];
            }
            if (!this.pendingGroupJoins.includes(userId)) {
                this.pendingGroupJoins.push(userId);
            }
        }
    }

    async leaveUserGroup(userId) {
        if (this.connection && this.isConnected && this.connection.state === 'Connected') {
            try {
                await this.connection.invoke('LeaveUserGroup', userId);
                
                // Ukloni iz pending liste ako je tamo
                if (this.pendingGroupJoins) {
                    const index = this.pendingGroupJoins.indexOf(userId);
                    if (index > -1) {
                        this.pendingGroupJoins.splice(index, 1);
                    }
                }
            } catch (error) {
                // Ignorišemo greške pri leave group
                console.log('Failed to leave user group');
            }
        }
    }

    async disconnect() {
        if (!this.connection) {
            return;
        }

        try {
            // Notify listeners pre disconnect-a
            this.notifyListeners('disconnecting', null);
            
            // Pokušaj clean disconnect
            await this.connection.stop();
            console.log('SignalR disconnected cleanly');
        } catch (error) {
            console.log('SignalR disconnect error:', error.message);
        } finally {
            // Cleanup u svakom slučaju
            this.connection = null;
            this.isConnected = false;
            this.pendingGroupJoins = [];
            // Notify listeners nakon disconnect-a
            this.notifyListeners('disconnected', null);
        }
    }

    addListener(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    removeListener(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    notifyListeners(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Error in listener callback:', error);
                }
            });
        }
    }

    isConnectionActive() {
        return this.isConnected && this.connection && this.connection.state === 'Connected';
    }

    getConnectionState() {
        if (!this.connection) {
            return 'NotInitialized';
        }
        return this.connection.state;
    }
}

// Export singleton instance
const signalRService = new SignalRService();
export default signalRService; 