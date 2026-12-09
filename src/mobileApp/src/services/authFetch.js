import AsyncStorage from '@react-native-async-storage/async-storage';
import config from '../config';

// Server zahteva prijavu za sve osim javnih ruta, pa se token dodaje na svaki
// zahtev ka našem API-ju (i samo ka njemu - nikad ka tuđim servisima).
const originalFetch = global.fetch;

global.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input?.url || String(input);

  if (!config.BASE_URL || !url.startsWith(`${config.BASE_URL}/`)) {
    return originalFetch(input, init);
  }

  const headers = new Headers(init.headers || input?.headers);
  if (!headers.has('Authorization')) {
    const token = await AsyncStorage.getItem('token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  return originalFetch(input, { ...init, headers });
};
