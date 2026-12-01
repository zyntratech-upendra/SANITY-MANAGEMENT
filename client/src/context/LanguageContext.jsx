import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const INDIAN_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', region: 'Official Link Language', group: 'Primary', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', region: 'Pan-India / Union Official', group: 'Popular', dir: 'ltr' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', region: 'Andhra Pradesh & Telangana', group: 'Popular', dir: 'ltr' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', region: 'Tamil Nadu & Puducherry', group: 'Popular', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', region: 'Karnataka', group: 'Popular', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', region: 'Kerala & Lakshadweep', group: 'Popular', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', region: 'Maharashtra & Goa', group: 'Popular', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', region: 'West Bengal & Tripura', group: 'Popular', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', region: 'Gujarat & Daman', group: 'Popular', dir: 'ltr' },
  { code: 'pa', name: 'Punjabi (Gurmukhi)', native: 'ਪੰਜਾਬੀ', region: 'Punjab & Chandigarh', group: 'Regional', dir: 'ltr' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', region: 'Odisha', group: 'Regional', dir: 'ltr' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', region: 'Assam', group: 'Regional', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', native: 'اردو', region: 'J&K, Telangana, UP & Bihar', group: 'Regional', dir: 'rtl' },
  { code: 'bho', name: 'Bhojpuri', native: 'भोजपुरी', region: 'Bihar, Eastern UP & Jharkhand', group: 'Regional', dir: 'ltr' },
  { code: 'mwr', name: 'Marwadi', native: 'मारवाड़ी', region: 'Rajasthan', group: 'Regional', dir: 'ltr' },
  { code: 'awa', name: 'Awadhi', native: 'अवधी', region: 'Central Uttar Pradesh', group: 'Regional', dir: 'ltr' },
  { code: 'tcy', name: 'Tulu', native: 'ತುಳು', region: 'Coastal Karnataka & Kasaragod', group: 'Regional', dir: 'ltr' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', region: 'Classical & Uttarakhand', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'gom', name: 'Konkani', native: 'कोंकणी', region: 'Goa & Konkan Coast', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'mni-Mtei', name: 'Manipuri (Meitei)', native: 'ꯃꯩꯇꯩꯂꯣꯟ', region: 'Manipur', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'mai', name: 'Maithili', native: 'मैथिली', region: 'Mithila (Bihar & Jharkhand)', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'doi', name: 'Dogri', native: 'डोगरी', region: 'Jammu & Himachal Pradesh', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'sat', name: 'Santali (Ol Chiki)', native: 'ᱥᱟᱱᱛᱟᱲᱤ', region: 'Jharkhand, Odisha & Bengal', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'sat-Latn', name: 'Santali (Latin)', native: 'Santali', region: 'Jharkhand, Odisha & Bengal', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', region: 'Sikkim & Darjeeling', group: 'Scheduled & Heritage', dir: 'ltr' },
  { code: 'sd', name: 'Sindhi', native: 'سنڌي', region: 'Gujarat, Rajasthan & Maharashtra', group: 'Scheduled & Heritage', dir: 'rtl' },
  { code: 'pa-Arab', name: 'Punjabi (Shahmukhi)', native: 'پنجابی', region: 'Western Punjab Heritage', group: 'Scheduled & Heritage', dir: 'rtl' },
  { code: 'kha', name: 'Khasi', native: 'Ka Ktien Khasi', region: 'Meghalaya', group: 'North-East Regional', dir: 'ltr' },
  { code: 'lus', name: 'Mizo', native: 'Mizo ṭawng', region: 'Mizoram', group: 'North-East Regional', dir: 'ltr' },
  { code: 'trp', name: 'Kokborok', native: 'Kokborok', region: 'Tripura', group: 'North-East Regional', dir: 'ltr' },
  { code: 'new', name: 'Newari (Nepalbhasa)', native: 'नेपाल भाषा', region: 'Sikkim & Darjeeling Belt', group: 'North-East Regional', dir: 'ltr' },
];

const LanguageContext = createContext(null);

const setGoogleTransCookie = (langCode) => {
  const value = langCode === 'en' ? '' : `/en/${langCode}`;
  if (langCode === 'en') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${window.location.hostname};`;
  } else {
    document.cookie = `googtrans=${value}; path=/;`;
    if (window.location.hostname && window.location.hostname !== 'localhost') {
      document.cookie = `googtrans=${value}; path=/; domain=.${window.location.hostname};`;
    }
  }
};

export const LanguageProvider = ({ children }) => {
  const [currentLang, setCurrentLang] = useState(() => {
    try {
      const saved = localStorage.getItem('sanity_selected_lang') || 'en';
      return INDIAN_LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [isTranslatorReady, setIsTranslatorReady] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const applyTranslationToDom = useCallback((langCode) => {
    const combo = document.querySelector('.goog-te-combo');
    if (!combo) return false;

    if (langCode === 'en') {
      const bannerFrame = document.querySelector('iframe.goog-te-banner-frame, iframe.VIpgJd-ZVi9od-ORHb-OEVmcd');
      if (bannerFrame && bannerFrame.contentDocument) {
        const restoreBtn = bannerFrame.contentDocument.querySelector('#\\:1\\.restore, button[id*="restore"]');
        if (restoreBtn) {
          restoreBtn.click();
          return true;
        }
      }
      combo.value = 'en';
      combo.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    const options = Array.from(combo.options || []);
    const exactOption = options.find((opt) => opt.value === langCode);
    const prefixOption = options.find(
      (opt) =>
        opt.value.toLowerCase() === langCode.toLowerCase() ||
        opt.value.split('-')[0] === langCode.split('-')[0]
    );
    const targetOption = exactOption || prefixOption;

    if (targetOption) {
      combo.value = targetOption.value;
      combo.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  }, []);

  // Load Google Translate Element Script safely once
  useEffect(() => {
    if (!document.getElementById('google_translate_element')) {
      const container = document.createElement('div');
      container.id = 'google_translate_element';
      container.className = 'notranslate';
      container.style.display = 'none';
      container.setAttribute('aria-hidden', 'true');
      document.body.appendChild(container);
    }

    const initGoogleTranslate = () => {
      if (window.google && window.google.translate && window.google.translate.TranslateElement) {
        const container = document.getElementById('google_translate_element');
        if (container && !container.hasChildNodes()) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: 'en',
              includedLanguages: INDIAN_LANGUAGES.map((l) => l.code).join(','),
              autoDisplay: false,
            },
            'google_translate_element'
          );
        }
        setIsTranslatorReady(true);
      }
    };

    window.googleTranslateElementInit = initGoogleTranslate;

    if (!document.getElementById('google-translate-script')) {
      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.type = 'text/javascript';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      script.onerror = () => {
        console.warn('[Translator] External translation engine unavailable in offline/restricted mode.');
      };
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      initGoogleTranslate();
    }
  }, []);

  // Sync document direction, data-translated attribute & Google Translate DOM
  useEffect(() => {
    const langObj = INDIAN_LANGUAGES.find((l) => l.code === currentLang) || INDIAN_LANGUAGES[0];
    document.documentElement.lang = langObj.code.split('-')[0];
    document.documentElement.dir = langObj.dir || 'ltr';
    if (langObj.code === 'en') {
      document.documentElement.removeAttribute('data-translated');
    } else {
      document.documentElement.setAttribute('data-translated', 'true');
    }

    if (!currentLang || currentLang === 'en') return;

    setGoogleTransCookie(currentLang);
    let attempts = 0;
    const interval = setInterval(() => {
      attempts += 1;
      if (applyTranslationToDom(currentLang) || attempts > 20) {
        clearInterval(interval);
      }
    }, 300);

    return () => clearInterval(interval);
  }, [currentLang, isTranslatorReady, applyTranslationToDom]);

  const changeLanguage = useCallback(
    (langCode) => {
      const langObj = INDIAN_LANGUAGES.find((l) => l.code === langCode) || INDIAN_LANGUAGES[0];
      setCurrentLang(langCode);
      try {
        localStorage.setItem('sanity_selected_lang', langCode);
      } catch (_) {}

      setGoogleTransCookie(langCode);
      document.documentElement.lang = langCode.split('-')[0];
      document.documentElement.dir = langObj.dir || 'ltr';

      if (langCode === 'en') {
        document.documentElement.removeAttribute('data-translated');
      } else {
        document.documentElement.setAttribute('data-translated', 'true');
      }

      const applied = applyTranslationToDom(langCode);

      if (langCode === 'en') {
        setTimeout(() => {
          const isStillTranslated =
            document.documentElement.classList.contains('translated-ltr') ||
            document.documentElement.classList.contains('translated-rtl');
          if (isStillTranslated) {
            window.location.reload();
          }
        }, 250);
      } else if (!applied) {
        let retries = 0;
        const retryTimer = setInterval(() => {
          retries += 1;
          if (applyTranslationToDom(langCode) || retries >= 10) {
            clearInterval(retryTimer);
          }
        }, 300);
      }

      setIsModalOpen(false);
    },
    [applyTranslationToDom]
  );

  const activeLanguageObj =
    INDIAN_LANGUAGES.find((l) => l.code === currentLang) || INDIAN_LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        languages: INDIAN_LANGUAGES,
        currentLang,
        activeLanguage: activeLanguageObj,
        isTranslatorReady,
        isModalOpen,
        setIsModalOpen,
        changeLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
};
