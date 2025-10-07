import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;

export const ratingService = {
    async getUserRating(userId) {
        const res = await fetch(`${API_BASE_URL}/rating/${userId}`);
        if (!res.ok) return null;
        return await res.json();
    },
    async setUserRating(userId, value) {
        const res = await fetch(`${API_BASE_URL}/rating`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, value })
        });
        if (!res.ok) throw new Error('Greška pri slanju ocene.');
        return await res.json();
    },
    async getAverageRating() {
        const res = await fetch(`${API_BASE_URL}/rating/average`);
        if (!res.ok) return 0;
        return await res.json();
    },
    async deleteUserRating(userId) {
        const res = await fetch(`${API_BASE_URL}/rating/${userId}`, {
            method: 'DELETE'
        });
        if (!res.ok && res.status !== 204) throw new Error('Greška pri brisanju ocene.');
        return true;
    },
    async getRatingsCount() {
        const res = await fetch(`${API_BASE_URL}/rating/count`);
        if (!res.ok) return 0;
        return await res.json();
    },
    async fetchUserRatingData(userId) {
        try {
            const data = await this.getUserRating(userId);
            if (data && data.value) {
                return { userRating: data.value, hasRated: true };
            } else {
                return { userRating: null, hasRated: false };
            }
        } catch (err) {
            throw new Error('Greška pri učitavanju vaše ocene.');
        }
    },
    async fetchAverageRatingData() {
        try {
            const avg = await this.getAverageRating();
            return Number(avg).toFixed(1);
        } catch (err) {
            return "0.0";
        }
    },
    async fetchTotalRatingsData() {
        try {
            const count = await this.getRatingsCount();
            return count;
        } catch (err) {
            return 0;
        }
    },
    async handleRatingAction(userId, value, isLoggedIn) {
        if (!isLoggedIn || !userId) {
            throw new Error('login_required');
        }
        
        try {
            await this.setUserRating(userId, value);
            return { userRating: value, hasRated: true };
        } catch (err) {
            throw new Error('Greška pri slanju ocene.');
        }
    },
    async handleResetRating(userId, isLoggedIn) {
        if (!isLoggedIn || !userId) {
            return { userRating: null, hasRated: false };
        }
        
        try {
            await this.deleteUserRating(userId);
            return { userRating: null, hasRated: false };
        } catch (err) {
            throw new Error('Greška pri brisanju ocene.');
        }
    },
    validateLoginForRating(isLoggedIn, userId) {
        if (!isLoggedIn || !userId) {
            return false;
        }
        return true;
    },
    formatAverageRating(averageRating) {
        return Number(averageRating).toFixed(1);
    }
}; 