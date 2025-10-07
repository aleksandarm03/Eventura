// import Constants from "expo-constants";

// console.log('API_URL from config:', Constants.expoConfig?.extra?.apiUrl);
// console.log('process.env.API_URL:', process.env.API_URL);
// console.log('Constants.expoConfig:', Constants.expoConfig);

// // Koristi direktno HTTP URL
// const BASE_URL = "http://192.168.1.2:5176";

// console.log('BASE_URL:', BASE_URL);

// export default {
//   BASE_URL,
// };


import Constants from "expo-constants";
import { API_CONFIG } from '../setup';

console.log('API_URL from config:', Constants.expoConfig?.extra?.apiUrl);
console.log('process.env.API_URL:', process.env.API_URL);
console.log('API_CONFIG.BASE_URL:', API_CONFIG.BASE_URL);
console.log('Constants.expoConfig:', Constants.expoConfig);

// Prvo pokušaj da čitaš iz setup.js, pa iz app.config.js kao fallback
const BASE_URL = API_CONFIG.BASE_URL || Constants.expoConfig?.extra?.apiUrl;

console.log('BASE_URL:', BASE_URL);

export default {
  BASE_URL,
};
