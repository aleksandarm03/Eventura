import config from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import simpleCacheService from './simpleCacheService';

class ApiService {
    constructor() {
        this.baseURL = config.BASE_URL;
    }

    // Helper za fetch sa default headers
    async fetchWithAuth(endpoint, options = {}) {
        const token = await this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Dodaj timeout za fetch pozive
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 sekundi timeout

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                ...options,
                headers,
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorText = await response.text();
                let errorMessage = `API Error: ${response.status}`;
                try {
                    const errorData = JSON.parse(errorText);
                    if (errorData.message) {
                        errorMessage = errorData.message;
                    }
                } catch {
                    if (errorText) {
                        errorMessage = errorText;
                    }
                }
                throw new Error(errorMessage);
            }

            const text = await response.text();
            try {
                return JSON.parse(text);
            } catch {
                return text;
            }
        } catch (error) {
            throw error;
        }
    }

    // Helper za FormData (upload slika)
    async uploadImage(imageUri, fileName = 'image.jpg') {
        const formData = new FormData();
        formData.append('file', {
            uri: imageUri,
            name: fileName,
            type: 'image/jpeg'
        });

        const response = await fetch(`${this.baseURL}/api/upload/image`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Greška pri otpremanju slike');
        }

        return response.json();
    }

    // User API calls
    async getUserById(userId) {
        return this.fetchWithAuth(`/api/user/${userId}`);
    }

    async updateUser(userId, updateData) {
        return this.fetchWithAuth(`/api/user/${userId}`, {
            method: 'PATCH',
            body: JSON.stringify(updateData)
        });
    }

    async updateUserProfile(userId, updateData) {
        return this.fetchWithAuth(`/api/user/${userId}`, {
            method: 'PATCH',
            body: JSON.stringify(updateData)
        });
    }

    // Event API calls
    async getEvents(useCache = true, forceRefresh = false) {
        const cacheKey = simpleCacheService.generateKey('/api/event');
        
        if (useCache && !forceRefresh) {
            return simpleCacheService.getOrFetch(cacheKey, () => this.fetchWithAuth('/api/event'));
        } else {
            const data = await this.fetchWithAuth('/api/event');
            simpleCacheService.set(cacheKey, data);
            return data;
        }
    }

    async getEventById(eventId, useCache = true, forceRefresh = false) {
        const cacheKey = simpleCacheService.generateKey(`/api/event/${eventId}`);
        
        if (useCache && !forceRefresh) {
            return simpleCacheService.getOrFetch(cacheKey, () => this.fetchWithAuth(`/api/event/${eventId}`));
        } else {
            const data = await this.fetchWithAuth(`/api/event/${eventId}`);
            simpleCacheService.set(cacheKey, data);
            return data;
        }
    }

    async getEventsByIds(ids) {
        if (!Array.isArray(ids) || ids.length === 0) return [];
        return this.fetchWithAuth('/api/event/multiple', {
            method: 'POST',
            body: JSON.stringify(ids)
        });
    }

    // Preporučeni događaji sa keširanjem
    async getRecommendedEvents(userId, useCache = true, forceRefresh = false) {
        const cacheKey = simpleCacheService.generateKey(`/api/event/recommended/${userId}`);
        
        if (useCache && !forceRefresh) {
            return simpleCacheService.getOrFetch(cacheKey, () => this.fetchWithAuth(`/api/event/recommended/${userId}`));
        } else {
            const data = await this.fetchWithAuth(`/api/event/recommended/${userId}`);
            simpleCacheService.set(cacheKey, data);
            return data;
        }
    }

    // Top selling događaji sa keširanjem
    async getTopSellingEvents(useCache = true, forceRefresh = false) {
        const cacheKey = simpleCacheService.generateKey('/api/event/top-selling');
        
        if (useCache && !forceRefresh) {
            return simpleCacheService.getOrFetch(cacheKey, () => this.fetchWithAuth('/api/event/top-selling'));
        } else {
            const data = await this.fetchWithAuth('/api/event/top-selling');
            simpleCacheService.set(cacheKey, data);
            return data;
        }
    }

    async createEvent(eventData) {
        return this.fetchWithAuth('/api/events', {
            method: 'POST',
            body: JSON.stringify(eventData)
        });
    }

    // Auth API calls
    async login(email, password) {
        const response = await fetch(`${this.baseURL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        if (!response.ok) {
            throw new Error('Greška pri prijavi');
        }

        return response.json();
    }

    async register(userData) {
        const response = await fetch(`${this.baseURL}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        if (!response.ok) {
            throw new Error('Greška pri registraciji');
        }

        return response.json();
    }

    // Email change API calls
    async requestEmailChange(newEmail) {
        return this.fetchWithAuth('/api/user/request-email-change', {
            method: 'POST',
            body: JSON.stringify({ newEmail: newEmail })
        });
    }

    async confirmEmailChange(token) {
        const response = await fetch(`${this.baseURL}/api/user/confirm-email-change`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ Token: token })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Greška pri potvrdi promene email-a');
        }

        return response.json();
    }

    async revertEmail(token, oldEmail, userId) {
        const response = await fetch(`${this.baseURL}/api/user/revert-email?token=${token}&oldEmail=${oldEmail}&userId=${userId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Greška pri vraćanju email-a');
        }

        return response.json();
    }

    // Helper za token (možeš koristiti AsyncStorage)
    async getToken() {
        // Čitaj token iz AsyncStorage
        return await AsyncStorage.getItem('token');
    }

    // Metode za upravljanje jednostavnim kešom
    clearCache() {
        return simpleCacheService.clear();
    }

    clearExpiredCache() {
        return simpleCacheService.clearExpired();
    }

    getCacheInfo() {
        return simpleCacheService.getCacheInfo();
    }
}

export const apiService = new ApiService();
export default apiService; 