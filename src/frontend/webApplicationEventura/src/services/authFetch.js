import config from '../config.js';

// Server zahteva prijavu za sve osim javnih ruta, pa se token dodaje na svaki
// zahtev ka našem API-ju (i samo ka njemu - nikad ka tuđim servisima).
const originalFetch = window.fetch.bind(window);

const isApiUrl = (url) => url.startsWith(config.API_BASE_URL) || url.startsWith('/api/');

window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const token = localStorage.getItem('authToken');

    if (!token || !isApiUrl(url)) {
        return originalFetch(input, init);
    }

    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
    if (!headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    return originalFetch(input, { ...init, headers });
};
