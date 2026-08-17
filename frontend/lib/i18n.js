'use client';
import { createContext, useContext, useState } from 'react';

// Starter set covering key UI strings only — verify with native speakers
// before production use, and extend to the remaining required languages
// (Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, etc.)
// following this same pattern.
export const translations = {
  en: {
    appName: 'DisasterSOS India', home: 'Home', sendSOS: 'Send SOS', emergency: 'Emergency',
    submit: 'Submit', location: 'Location', govPortal: 'Government Portal', citizen: 'Citizen',
    callEmergency: 'In a life-threatening emergency, call 112 immediately.',
  },
  hi: {
    appName: 'डिज़ास्टरएसओएस इंडिया', home: 'होम', sendSOS: 'एसओएस भेजें', emergency: 'आपातकाल',
    submit: 'जमा करें', location: 'स्थान', govPortal: 'सरकारी पोर्टल', citizen: 'नागरिक',
    callEmergency: 'जानलेवा आपातकाल में तुरंत 112 पर कॉल करें।',
  },
  ta: {
    appName: 'டிசாஸ்டர்எஸ்ஓஎஸ் இந்தியா', home: 'முகப்பு', sendSOS: 'எஸ்ஓஎஸ் அனுப்பு', emergency: 'அவசரநிலை',
    submit: 'சமர்ப்பிக்கவும்', location: 'இடம்', govPortal: 'அரசு போர்ட்டல்', citizen: 'குடிமகன்',
    callEmergency: 'உயிருக்கு ஆபத்தான அவசரநிலையில் உடனே 112ஐ அழைக்கவும்.',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');
  const t = (key) => translations[lang]?.[key] || translations.en[key] || key;
  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
