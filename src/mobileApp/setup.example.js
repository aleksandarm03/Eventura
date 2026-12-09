// Kopirati u setup.js (nije u git-u) i po potrebi upisati adresu backend-a.
// Na telefonu "localhost" nije vaš računar - upišite IP adresu računara,
// a za Android emulator http://10.0.2.2:11022.
// Prazna vrednost znači da se koristi "extra.apiUrl" iz app.json.
export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL || '',
};
