// Jednostavan servis za keširanje podataka u memoriji
class SimpleCacheService {
  constructor() {
    this.cache = new Map(); // Koristi Map za brže pristupanje
    this.timestamps = new Map(); // Čuva vremena kada su podaci učitani
    this.defaultTTL = 5 * 60 * 1000; // 5 minuta
  }

  // Generiše ključ za keš
  generateKey(endpoint, params = {}) {
    const paramString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    return `${endpoint}${paramString ? `?${paramString}` : ''}`;
  }

  // Čuva podatke u memoriju
  set(key, data) {
    this.cache.set(key, data);
    this.timestamps.set(key, Date.now());
  }

  // Dohvata podatke iz memorije
  get(key) {
    const data = this.cache.get(key);
    const timestamp = this.timestamps.get(key);
    
    if (!data || !timestamp) {
      return null;
    }

    const now = Date.now();
    const isExpired = (now - timestamp) > this.defaultTTL;

    if (isExpired) {
      this.cache.delete(key);
      this.timestamps.delete(key);
      return null;
    }

    return data;
  }

  // Uklanja podatke iz memorije
  remove(key) {
    this.cache.delete(key);
    this.timestamps.delete(key);
  }

  // Čisti sve podatke iz memorije
  clear() {
    this.cache.clear();
    this.timestamps.clear();
  }

  // Čisti istekle podatke
  clearExpired() {
    const now = Date.now();
    const keysToRemove = [];

    for (const [key, timestamp] of this.timestamps) {
      if ((now - timestamp) > this.defaultTTL) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => {
      this.cache.delete(key);
      this.timestamps.delete(key);
    });
  }

  // Dohvata podatke iz keša ili API-ja
  async getOrFetch(key, fetchFunction) {
    // Prvo proveri keš
    const cachedData = this.get(key);
    if (cachedData !== null) {
      return cachedData;
    }

    // Ako nema u kešu, dohvati sa API-ja
    try {
      const data = await fetchFunction();
      this.set(key, data);
      return data;
    } catch (error) {
      console.error('Error fetching data:', error);
      throw error;
    }
  }

  // Osvežava podatke (ignoriše TTL)
  async refresh(key, fetchFunction) {
    try {
      const data = await fetchFunction();
      this.set(key, data);
      return data;
    } catch (error) {
      console.error('Error refreshing cache:', error);
      throw error;
    }
  }

  // Dohvata informacije o kešu
  getCacheInfo() {
    const cacheInfo = [];
    for (const [key, timestamp] of this.timestamps) {
      cacheInfo.push({
        key,
        timestamp,
        ttl: this.defaultTTL,
        isExpired: (Date.now() - timestamp) > this.defaultTTL
      });
    }
    return cacheInfo;
  }
}

export default new SimpleCacheService();
