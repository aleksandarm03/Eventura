import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;

export const userService = {
    // Dohvati trenutnog korisnika
    async getCurrentUser() {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                throw new Error('Nema token-a');
            }

            const response = await fetch(`${API_BASE_URL}/user/me`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Greška pri dohvatanju korisnika');
            }

            const userData = await response.json();
            return userData;
        } catch (error) {
            console.error('Error fetching current user:', error);
            throw error;
        }
    },

    // Ažuriraj preferencije korisnika
    async updateUserPreferences(preferences) {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                throw new Error('Nema token-a');
            }

            const response = await fetch(`${API_BASE_URL}/user/me`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    preferencijekorisnika: preferences
                })
            });

            if (!response.ok) {
                throw new Error('Greška pri ažuriranju preferencija');
            }

            return await response.json();
        } catch (error) {
            console.error('Error updating user preferences:', error);
            throw error;
        }
    }
}; 