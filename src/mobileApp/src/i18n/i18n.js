import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import engleski from "./engleski.json";
import srpski from "./srpski.json";
i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v3',  
    resources: {
      engleski: { translation: engleski },
      srpski: { translation: srpski },
    },
    lng: "srpski", 
    fallbackLng: "srpski",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;

