import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import translationEN from './engleski.json';
import translationSR from './srpski.json';

const resources = {
  en: { translation: translationEN },
  sr: { translation: translationSR }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'sr',
    interpolation: { escapeValue: false },
    detection: {
      order: ['navigator', 'htmlTag'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
      checkWhitelist: true
    },
    react: {
      useSuspense: false
    },
    saveMissing: false,
    updateMissing: false
  });

export default i18n;