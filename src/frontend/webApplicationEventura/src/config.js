// Centralna konfiguracija za Eventura aplikaciju
const backend = import.meta.env.VITE_BACKEND_URL || 'http://softeng.pmf.kg.ac.rs:11022';
const config = {
    // Backend API URL
    API_BASE_URL: `${backend}/api`,
    // Backend base URL (bez /api)
    BACKEND_BASE_URL: backend,
    // Frontend URL (na kojem će frontend biti dostupan)
    FRONTEND_BASE_URL: 'http://softeng.pmf.kg.ac.rs:11023',
    // Portovi
    BACKEND_PORT: 11022,
    FRONTEND_PORT: 11023,
    // IP adresa servera
    IP_ADDRESS: 'softeng.pmf.kg.ac.rs'
};
 
export default config;