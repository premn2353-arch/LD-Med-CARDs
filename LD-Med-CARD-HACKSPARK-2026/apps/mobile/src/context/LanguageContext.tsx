import React, { createContext, useContext, useState } from 'react';

export type MobileLanguage = 'en' | 'ta';

const DICT: Record<MobileLanguage, Record<string, string>> = {
  en: {
    identityBanner: 'LD MED-CARD · LIFETIME DIGITAL MED CARD',
    bloodGroup: 'Blood Group',
    profileComplete: 'Complete',
    medicalRecords: 'Medical Records',
    pendingConsents: 'Pending Consents',
    appointments: 'Appointments',
    allergies: 'Allergies',
    quickActions: 'Quick Actions',
    aiReportAssistant: 'AI Medical Report Assistant (EN / தமிழ்)',
    viewMediIdCard: 'View Digital Medi-ID Card',
    manageEmergencyQr: 'Manage Emergency QR Token',
    scanEmergencyQr: 'Scan an Emergency QR Code (Camera)',
    viewAppointments: 'View Appointments',
    notificationsProfile: 'Notifications & Profile Settings',
    timelineTab: 'Timeline',
    recordsTab: 'Records',
    prescriptionsTab: 'Rx',
    explainWithAi: 'Explain with AI',
    dashboard: 'Dashboard',
    records: 'Records',
    emergencyQr: 'Emergency QR',
    consents: 'Consents',
    profile: 'Profile',
    aiTitle: 'AI Medical Report Assistant',
    aiSubtitle: 'Plain-language educational explanations in English & Tamil.',
    aiDisclaimer: 'Educational assistant only — does not diagnose conditions or prescribe treatment. Always consult a licensed physician.',
    pasteReportLabel: 'Paste Lab Report or Clinical Summary',
    savedRecordLabel: 'Or Tap a Saved Medical Record',
    analyzeBtn: 'Explain Report with AI',
    analyzing: 'Analyzing report...',
    englishSummary: 'English Explanation',
    tamilSummary: 'தமிழ் விளக்கம் (Tamil Explanation)',
    keyTerms: 'Medical Terms Glossary',
    questionsForDoctor: 'Questions for Your Doctor',
  },
  ta: {
    identityBanner: 'ஒருங்கிணைந்த டிஜிட்டல் மருத்துவ அடையாளம்',
    bloodGroup: 'இரத்த வகை',
    profileComplete: 'நிறைவு',
    medicalRecords: 'மருத்துவ பதிவுகள்',
    pendingConsents: 'ஒப்புதல் கோரிக்கைகள்',
    appointments: 'சந்திப்புகள்',
    allergies: 'ஒவ்வாமைகள்',
    quickActions: 'விரைவு செயல்கள்',
    aiReportAssistant: 'AI மருத்துவ அறிக்கை உதவியாளர் (EN / தமிழ்)',
    viewMediIdCard: 'டிஜிட்டல் மெடி-ஐடி அட்டை',
    manageEmergencyQr: 'அவசர QR குறியீடு மேலாண்மை',
    scanEmergencyQr: 'அவசர QR குறியீட்டை ஸ்கேன் செய்',
    viewAppointments: 'மருத்துவர் சந்திப்புகள்',
    notificationsProfile: 'அறிவிப்புகள் & சுயவிவரம்',
    timelineTab: 'காலவரிசை',
    recordsTab: 'பதிவுகள்',
    prescriptionsTab: 'மருந்துகள்',
    explainWithAi: 'AI விளக்கம்',
    dashboard: 'முகப்பு',
    records: 'பதிவுகள்',
    emergencyQr: 'அவசர QR',
    consents: 'ஒப்புதல்கள்',
    profile: 'சுயவிவரம்',
    aiTitle: 'AI மருத்துவ அறிக்கை உதவியாளர்',
    aiSubtitle: 'ஆங்கிலம் மற்றும் தமிழில் எளிய மருத்துவ அறிக்கை விளக்கம்.',
    aiDisclaimer: 'கல்வி நோக்கத்திற்காக மட்டுமே — நோய் கண்டறிதல் அல்லது மருந்து பரிந்துரை அல்ல. எப்போதும் உரிமம் பெற்ற மருத்துவரை அணுகவும்.',
    pasteReportLabel: 'மருத்துவ அறிக்கை உரையை ஒட்டவும்',
    savedRecordLabel: 'அல்லது சேமிக்கப்பட்ட பதிவைத் தேர்ந்தெடுக்கவும்',
    analyzeBtn: 'AI மூலம் விளக்கம் பெறுக',
    analyzing: 'அறிக்கை பகுப்பாய்வு செய்யப்படுகிறது...',
    englishSummary: 'ஆங்கில விளக்கம் (English)',
    tamilSummary: 'தமிழ் விளக்கம்',
    keyTerms: 'மருத்துவச் சொற்கள் விளக்கம்',
    questionsForDoctor: 'மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்',
  },
};

interface MobileLanguageContextValue {
  lang: MobileLanguage;
  setLang: (lang: MobileLanguage) => void;
  t: (key: string) => string;
}

const MobileLanguageContext = createContext<MobileLanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  t: (key) => key,
});

export function MobileLanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<MobileLanguage>('en');
  const t = (key: string) => DICT[lang][key] || DICT.en[key] || key;

  return (
    <MobileLanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </MobileLanguageContext.Provider>
  );
}

export function useMobileLanguage() {
  return useContext(MobileLanguageContext);
}
