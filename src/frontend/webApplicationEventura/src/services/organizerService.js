import config from '../config.js';

const API_BASE_URL = config.API_BASE_URL;

// Keš za memoization
const cache = new Map();
const pendingRequests = new Map();

// Debounce utility
const debounce = (func, wait) => {
  let timeout;
  let lastPromise = null;
  let isExecuting = false;
  
  return function executedFunction(...args) {
    // Ako je funkcija već u toku izvršavanja, vrati postojeći Promise
    if (isExecuting && lastPromise) {
      return lastPromise;
    }
    
    const later = () => {
      clearTimeout(timeout);
      timeout = null;
      isExecuting = false;
      lastPromise = null;
    };
    
    // Ako postoji timeout, poništi ga
    if (timeout) {
      clearTimeout(timeout);
    }
    
    // Postavi timeout
    timeout = setTimeout(later, wait);
    
    // Označi da je funkcija u toku izvršavanja
    isExecuting = true;
    
    // Kreiraj novi Promise i sačuvaj referencu
    lastPromise = func(...args);
    
    // Dodaj error handling
    lastPromise.catch(() => {
      isExecuting = false;
      lastPromise = null;
    });
    
    return lastPromise;
  };
};

// Memoization utility
const memoize = (func, keyGenerator) => {
  return async (...args) => {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
    
    // Proveri keš
    if (cache.has(key)) {
      return cache.get(key);
    }
    
    // Proveri da li je zahtev već u toku
    if (pendingRequests.has(key)) {
      return pendingRequests.get(key);
    }
    
    // Kreiraj novi zahtev
    const promise = func(...args);
    pendingRequests.set(key, promise);
    
    try {
      const result = await promise;
      cache.set(key, result);
      pendingRequests.delete(key);
      return result;
    } catch (error) {
      pendingRequests.delete(key);
      throw error;
    }
  };
};

export const organizerService = {
    // Memoizovana verzija getUserById
    getUserById: memoize(async (id) => {
        try {
            const token = localStorage.getItem('authToken');
            const response = await fetch(`${API_BASE_URL}/user/${id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('User API error:', errorText);
                throw new Error(`Greška pri dohvatanju korisnika: ${response.status} - ${errorText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('User API fetch error:', error);
            throw error;
        }
    }, (id) => `user_${id}`),

    // Debounced verzija getEventsByOrganizerUser
    getEventsByOrganizerUser: debounce(async (userId) => {
        try {
            const token = localStorage.getItem('authToken');
            // Koristi EventController endpoint koji direktno dohvata događaje za korisnika
            const response = await fetch(`${API_BASE_URL}/event/for-user/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Events API error:', errorText);
                throw new Error(`Greška pri dohvatanju događaja: ${response.status} - ${errorText}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Events API fetch error:', error);
            throw error;
        }
    }, 300), // 300ms debounce

    async getStatsByOrganizerId(organizerId) {
        const events = await this.getEventsByOrganizerUser(organizerId);
        const totalEvents = events.length;
        let totalAttendees = 0;
        let totalPrihod = 0;
        events.forEach(ev => {
            if (ev.kapacitet) totalAttendees += ev.kapacitet;
            if (ev.prihod) totalPrihod += ev.prihod;
        });
        return {
            totalEvents,
            totalAttendees,
            totalPrihod
        };
    },

    async getOrganizerRevenue(organizerId) {
        try {
            const token = localStorage.getItem('authToken');
            
            if (!token) {
                throw new Error('Niste ulogovani. Molimo prijavite se.');
            }

            const response = await fetch(`${API_BASE_URL}/Event/organizer-revenue/${organizerId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(errorData || 'Greška pri učitavanju prihoda');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Get organizer revenue error:', error);
            throw error;
        }
    },

    // Utility funkcije za upravljanje kešom
    clearCache() {
        cache.clear();
        pendingRequests.clear();
    },

    clearUserCache(userId) {
        const key = `user_${userId}`;
        cache.delete(key);
        pendingRequests.delete(key);
    },

    // Preload kritičnih podataka
    async preloadUserData(userId) {
        try {
            await this.getUserById(userId);
            await this.getEventsByOrganizerUser(userId);
        } catch (error) {
            console.warn('Preload failed:', error);
        }
    }
}; 