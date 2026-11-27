import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';

const SUPPORTED = ['en', 'hi', 'kn'];
const stored = typeof window !== 'undefined' ? window.localStorage.getItem('sv_lang') : 'en';
const initialLang = SUPPORTED.includes(stored) ? stored : 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    kn: { translation: kn }
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

function applyHtmlLang(lng) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng;
  }
}

applyHtmlLang(initialLang);

i18n.on('languageChanged', (lng) => {
  const safe = SUPPORTED.includes(lng) ? lng : 'en';
  applyHtmlLang(safe);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('sv_lang', safe);
  }
});

export default i18n;
