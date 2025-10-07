import { authService } from './authService';
import config from '../config.js';

// HTTP Interceptor za validaciju token-a
export const httpInterceptor = {
    // Interceptiraj sve fetch zahteve
    async interceptRequest(url, options = {}) {
        const token = authService.getToken();
        
        if (token) {
            // Dodaj Authorization header
            options.headers = {
                ...options.headers,
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            };
        }
        
        return { url, options };
    },
    
    // Interceptiraj sve fetch odgovore
    async interceptResponse(response, url, options) {
        // Ako je odgovor 401 (Unauthorized), token je nevažeći
        if (response.status === 401) {
            console.warn('Token je nevažeći, odjavljujem korisnika');
            authService.logout();
            
            // Redirektuj na login stranicu
            if (typeof window !== 'undefined') {
                window.location.href = '/login';
            }
            
            return response;
        }
        
        // Ako je odgovor 403 (Forbidden), korisnik nema dozvolu
        if (response.status === 403) {
            console.warn('Korisnik nema dozvolu za ovu akciju');
            return response;
        }
        
        return response;
    }
};

// Wrapper funkcija za fetch sa interceptorom
export const secureFetch = async (url, options = {}) => {
    try {
        // Interceptiraj zahtev
        const { url: interceptedUrl, options: interceptedOptions } = await httpInterceptor.interceptRequest(url, options);
        
        // Pošalji zahtev
        const response = await fetch(interceptedUrl, interceptedOptions);
        
        // Interceptiraj odgovor
        const interceptedResponse = await httpInterceptor.interceptResponse(response, url, options);
        
        return interceptedResponse;
    } catch (error) {
        console.error('HTTP Interceptor error:', error);
        throw error;
    }
};

// Validacija token-a sa serverom
export const validateTokenWithServer = async () => {
    try {
        const token = authService.getToken();
        if (!token) {
            return false;
        }
        
        const decoded = authService.decodeToken(token);
        const userId = decoded?.id || decoded?.userId;
        if (!userId) {
            return false;
        }
        
        // Koristi obični fetch umesto secureFetch da izbegnemo beskonačnu petlju
        const response = await fetch(`${config.BACKEND_BASE_URL}/api/user/${userId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            return false;
        }
        
        const userData = await response.json();
        
        // Mapiraj brojčanu ulogu u string
        const roleMap = {
            0: 'KORISNIK',
            1: 'ORGANIZATOR', 
            2: 'DOBAVLJAC',
            3: 'SUPER_ADMIN'
        };
        
        const serverRole = roleMap[userData.role] || userData.role;
        const tokenRole = decoded.role;
        
        // Proveri da li se uloge poklapaju
        if (serverRole !== tokenRole) {
            return false;
        }
        
        return true;
    } catch (error) {
        return false;
    }
};