import React, { createContext, useContext, useState } from 'react';

export type AppLanguage = 'en' | 'ta';

const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    // Public Navigation & Hero
    'nav.features': 'Features',
    'nav.howItWorks': 'How It Works',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.signIn': 'Sign In',
    'nav.openPortal': 'Open Portal',
    'hero.eyebrow': 'LD Med-CARD · Lifetime Digital Med Cards · HACKSPARK 2026',
    'hero.title': 'One Person. One Medical Identity. One Secure Health Record.',
    'hero.subtitle':
      'LD Med-CARD (Lifetime Digital Med Cards) gives every patient a unique Medi-ID that unifies clinical history, digital prescriptions, diagnostic reports, allergies, AI-assisted English & Tamil report explanations, and revocable emergency QR access—strictly under patient-controlled consent.',
    'hero.createId': 'Create Your Medi-ID',
    'hero.exploreDemo': 'Explore Demo Portals',
    'hero.downloadZip': 'Download LD Med-CARD ZIP',
    'stats.patients': 'Registered Patients',
    'stats.doctors': 'Verified Doctors',
    'stats.hospitals': 'Verified Hospitals',
    'stats.records': 'Clinical Records',
    'stats.consents': 'Active Consents',

    // Common Portal Chrome
    'portal.patient': 'Patient Portal',
    'portal.doctor': 'Doctor Portal',
    'portal.hospital': 'Hospital Portal',
    'portal.admin': 'Admin Console',
    'portal.notifications': 'Notifications',
    'portal.signOut': 'Sign Out',
    'role.patient': 'Patient Account',
    'role.doctor': 'Clinician Account',
    'role.hospital': 'Hospital Institution',
    'role.admin': 'Platform Administrator',

    // Patient Nav
    'pnav.dashboard': 'Dashboard',
    'pnav.mediId': 'Medical ID',
    'pnav.profile': 'My Profile',
    'pnav.history': 'Medical Timeline',
    'pnav.aiAssistant': 'AI Report Assistant',
    'pnav.prescriptions': 'Prescriptions',
    'pnav.reports': 'Reports Vault',
    'pnav.allergies': 'Allergies',
    'pnav.medications': 'Medications',
    'pnav.appointments': 'Appointments',
    'pnav.emergencyQr': 'Emergency QR',
    'pnav.consents': 'Consent Management',
    'pnav.accessHistory': 'Access History',
    'pnav.notifications': 'Notifications',
    'pnav.settings': 'Settings',

    // Doctor Nav
    'dnav.dashboard': 'Dashboard',
    'dnav.search': 'Patient Search',
    'dnav.accessRequests': 'Access Requests',
    'dnav.records': 'Authorized Records',
    'dnav.prescriptions': 'Prescriptions',
    'dnav.appointments': 'Appointments',
    'dnav.profile': 'Profile',
    'dnav.notifications': 'Notifications',

    // Hospital Nav
    'hnav.dashboard': 'Dashboard',
    'hnav.profile': 'Hospital Profile',
    'hnav.doctors': 'Doctors',
    'hnav.departments': 'Departments',
    'hnav.staff': 'Staff & Permissions',
    'hnav.appointments': 'Appointments',
    'hnav.accessRequests': 'Access & Patients',
    'hnav.reports': 'Reports',

    // Admin Nav
    'anav.dashboard': 'Dashboard',
    'anav.patients': 'Patients',
    'anav.doctors': 'Doctors',
    'anav.hospitals': 'Hospitals',
    'anav.verification': 'Verification',
    'anav.appointments': 'Appointments',
    'anav.auditLogs': 'Audit Logs',
    'anav.settings': 'System Settings',

    // Patient Dashboard & Key Features
    'patient.welcomeBack': 'Welcome back',
    'patient.bloodGroup': 'Blood Group',
    'patient.profileCompletion': 'Profile Completion',
    'patient.viewMediId': 'View Medi-ID Card',
    'patient.emergencyQr': 'Emergency QR',
    'patient.explainReport': 'AI Report Assistant',
    'patient.allergyAlertTitle': 'Documented High-Severity Allergies',
    'patient.manageAllergies': 'Manage Allergies',
    'patient.reviewConsent': 'Review Consent',
    'patient.kpiRecords': 'Medical Records',
    'patient.kpiPrescriptions': 'Prescriptions',
    'patient.kpiVisits': 'Upcoming Visits',
    'patient.kpiConsents': 'Active Consents',
    'patient.recentRecords': 'Recent Medical Records',
    'patient.upcomingAppointments': 'Upcoming Appointments',
    'patient.recentPrescriptions': 'Recent Digital Prescriptions',
    'patient.viewAll': 'View all',
    'patient.manage': 'Manage',
    'patient.downloadPdf': 'Download PDF',
    'patient.printCard': 'Print Card',

    // Timeline
    'timeline.title': 'Unified Chronological Medical Timeline',
    'timeline.subtitle':
      'Consultations, prescriptions, lab reports, surgeries, allergies, and active medications organized in one chronological record.',
    'timeline.addEntry': 'Add Historical Entry',
    'timeline.explainWithAi': 'Explain with AI',

    // AI Assistant
    'ai.title': 'AI Medical Report Assistant (English & Tamil)',
    'ai.subtitle':
      'Upload a lab or diagnostic report, select an existing record, or paste clinical text to receive a plain-language educational explanation in English and Tamil.',
    'ai.safetyHeader': 'AI-Generated Educational Explanation — Not a Medical Diagnosis',
    'ai.safetyBody':
      'This tool explains medical terminology and summarizes key sections to help you prepare for your doctor visit. It never diagnoses conditions or prescribes medication.',
    'ai.analyzeButton': 'Generate English & Tamil Explanation',
    'ai.analyzing': 'Analyzing medical report with Gemini AI...',
    'ai.tabBilingual': 'Bilingual (EN + தமிழ்)',
    'ai.tabEnglish': 'English',
    'ai.tabTamil': 'தமிழ் (Tamil)',
    'ai.termsTitle': 'Medical Terminology Explained',
    'ai.sectionsTitle': 'Key Report Sections',
    'ai.doctorQuestionsTitle': 'Questions to Discuss with Your Doctor',
    'ai.extractedTitle': 'Readable Findings Extracted',

    // Consents & Emergency QR
    'consent.title': 'Patient-Controlled Consent Management',
    'consent.subtitle':
      'Review every access request, narrow permitted record categories, choose duration, or revoke access at any moment.',
    'consent.approveSelected': 'Approve Selected Categories',
    'consent.reject': 'Reject Request',
    'consent.revoke': 'Revoke Access Now',
    'qr.title': 'Emergency QR Access Control',
    'qr.subtitle':
      'Generate a cryptographically random, expiring, revocable QR code. Full medical history is never exposed.',
  },
  ta: {
    // Public Navigation & Hero
    'nav.features': 'சிறப்பம்சங்கள்',
    'nav.howItWorks': 'செயல்பாட்டு முறை',
    'nav.about': 'எங்களைப் பற்றி',
    'nav.contact': 'தொடர்பு',
    'nav.signIn': 'உள்நுழைக',
    'nav.openPortal': 'தளத்தைத் திறக்க',
    'hero.eyebrow': 'LD Med-CARD · வாழ்நாள் டிஜிட்டல் மருத்துவ அட்டைகள் · HACKSPARK 2026',
    'hero.title': 'ஒரு நபர். ஒரு மருத்துவ அடையாளம். ஒரு பாதுகாப்பான சுகாதாரப் பதிவு.',
    'hero.subtitle':
      'LD Med-CARD (Lifetime Digital Med Cards) ஒவ்வொரு நோயாளிக்கும் தனித்துவமான Medi-ID வழங்குகிறது. மருத்துவ வரலாறு, டிஜிட்டல் மருந்துச் சீட்டுகள், ஆய்வக அறிக்கைகள், ஒவ்வாமை விவரங்கள், தமிழ் & ஆங்கில AI அறிக்கை விளக்கம் மற்றும் அவசரகால QR அணுகலை நோயாளியின் அனுமதியுடன் பாதுகாப்பாக ஒருங்கிணைக்கிறது.',
    'hero.createId': 'உங்கள் Medi-ID உருவாக்கவும்',
    'hero.exploreDemo': 'மாதிரி தளங்களைப் பார்க்க',
    'hero.downloadZip': 'LD Med-CARD ZIP பதிவிறக்கவும்',
    'stats.patients': 'பதிவு செய்த நோயாளிகள்',
    'stats.doctors': 'சரிபார்க்கப்பட்ட மருத்துவர்கள்',
    'stats.hospitals': 'சரிபார்க்கப்பட்ட மருத்துவமனைகள்',
    'stats.records': 'மருத்துவப் பதிவுகள்',
    'stats.consents': 'செயலில் உள்ள அனுமதிகள்',

    // Common Portal Chrome
    'portal.patient': 'நோயாளி தளம்',
    'portal.doctor': 'மருத்துவர் தளம்',
    'portal.hospital': 'மருத்துவமனை தளம்',
    'portal.admin': 'நிர்வாக தளம்',
    'portal.notifications': 'அறிவிப்புகள்',
    'portal.signOut': 'வெளியேறுக',
    'role.patient': 'நோயாளி கணக்கு',
    'role.doctor': 'மருத்துவர் கணக்கு',
    'role.hospital': 'மருத்துவமனை நிறுவனம்',
    'role.admin': 'தள நிர்வாகி',

    // Patient Nav
    'pnav.dashboard': 'முகப்பு',
    'pnav.mediId': 'மருத்துவ அடையாள அட்டை',
    'pnav.profile': 'எனது சுயவிவரம்',
    'pnav.history': 'மருத்துவ காலவரிசை',
    'pnav.aiAssistant': 'AI அறிக்கை உதவியாளர்',
    'pnav.prescriptions': 'மருந்துச் சீட்டுகள்',
    'pnav.reports': 'அறிக்கைகள் காப்பகம்',
    'pnav.allergies': 'ஒவ்வாமைகள்',
    'pnav.medications': 'மருந்துகள்',
    'pnav.appointments': 'மருத்துவ சந்திப்புகள்',
    'pnav.emergencyQr': 'அவசரகால QR',
    'pnav.consents': 'அனுமதி மேலாண்மை',
    'pnav.accessHistory': 'அணுகல் வரலாறு',
    'pnav.notifications': 'அறிவிப்புகள்',
    'pnav.settings': 'அமைப்புகள்',

    // Doctor Nav
    'dnav.dashboard': 'முகப்பு',
    'dnav.search': 'நோயாளி தேடல்',
    'dnav.accessRequests': 'அணுகல் கோரிக்கைகள்',
    'dnav.records': 'அனுமதிக்கப்பட்ட பதிவுகள்',
    'dnav.prescriptions': 'மருந்துச் சீட்டுகள்',
    'dnav.appointments': 'சந்திப்புகள்',
    'dnav.profile': 'சுயவிவரம்',
    'dnav.notifications': 'அறிவிப்புகள்',

    // Hospital Nav
    'hnav.dashboard': 'முகப்பு',
    'hnav.profile': 'மருத்துவமனை விவரம்',
    'hnav.doctors': 'மருத்துவர்கள்',
    'hnav.departments': 'துறைகள்',
    'hnav.staff': 'ஊழியர்கள் & அனுமதிகள்',
    'hnav.appointments': 'சந்திப்புகள்',
    'hnav.accessRequests': 'அணுகல் & நோயாளிகள்',
    'hnav.reports': 'அறிக்கைகள்',

    // Admin Nav
    'anav.dashboard': 'முகப்பு',
    'anav.patients': 'நோயாளிகள்',
    'anav.doctors': 'மருத்துவர்கள்',
    'anav.hospitals': 'மருத்துவமனைகள்',
    'anav.verification': 'சரிபார்ப்பு',
    'anav.appointments': 'சந்திப்புகள்',
    'anav.auditLogs': 'தணிக்கை பதிவுகள்',
    'anav.settings': 'அமைப்புகள்',

    // Patient Dashboard & Key Features
    'patient.welcomeBack': 'மீண்டும் வருக',
    'patient.bloodGroup': 'இரத்த வகை',
    'patient.profileCompletion': 'சுயவிவர நிறைவு',
    'patient.viewMediId': 'Medi-ID அட்டை பார்க்க',
    'patient.emergencyQr': 'அவசரகால QR',
    'patient.explainReport': 'AI அறிக்கை உதவியாளர்',
    'patient.allergyAlertTitle': 'பதிவு செய்யப்பட்ட தீவிர ஒவ்வாமைகள்',
    'patient.manageAllergies': 'ஒவ்வாமைகளை நிர்வகிக்க',
    'patient.reviewConsent': 'அனுமதியை சரிபார்க்க',
    'patient.kpiRecords': 'மருத்துவப் பதிவுகள்',
    'patient.kpiPrescriptions': 'மருந்துச் சீட்டுகள்',
    'patient.kpiVisits': 'வரவிருக்கும் சந்திப்புகள்',
    'patient.kpiConsents': 'செயலில் உள்ள அனுமதிகள்',
    'patient.recentRecords': 'சமீபத்திய மருத்துவப் பதிவுகள்',
    'patient.upcomingAppointments': 'வரவிருக்கும் மருத்துவ சந்திப்புகள்',
    'patient.recentPrescriptions': 'சமீபத்திய டிஜிட்டல் மருந்துச் சீட்டுகள்',
    'patient.viewAll': 'அனைத்தையும் பார்க்க',
    'patient.manage': 'நிர்வகிக்க',
    'patient.downloadPdf': 'PDF பதிவிறக்கம்',
    'patient.printCard': 'அச்சிடவும்',

    // Timeline
    'timeline.title': 'ஒருங்கிணைந்த மருத்துவ வரலாற்று காலவரிசை',
    'timeline.subtitle':
      'ஆலோசனைகள், மருந்துச் சீட்டுகள், ஆய்வக அறிக்கைகள், அறுவை சிகிச்சைகள், ஒவ்வாமைகள் மற்றும் மருந்துகள் ஒரே காலவரிசையில்.',
    'timeline.addEntry': 'புதிய பதிவைச் சேர்',
    'timeline.explainWithAi': 'AI விளக்கம் பெறுக',

    // AI Assistant
    'ai.title': 'AI மருத்துவ அறிக்கை உதவியாளர் (ஆங்கிலம் & தமிழ்)',
    'ai.subtitle':
      'ஆய்வக அல்லது நோயறிதல் அறிக்கையைப் பதிவேற்றவும், உங்கள் பதிவைத் தேர்ந்தெடுக்கவும், அல்லது உரையை ஒட்டவும் — எளிய தமிழ் மற்றும் ஆங்கிலத்தில் கல்வி விளக்கத்தைப் பெறுங்கள்.',
    'ai.safetyHeader': 'AI உருவாக்கிய கல்வி விளக்கம் — இது மருத்துவ நோய் கண்டறிதல் அல்ல',
    'ai.safetyBody':
      'இந்த உதவியாளர் மருத்துவச் சொற்களை எளிமையாக விளக்கி, மருத்துவரிடம் கேட்க வேண்டிய முக்கிய கேள்விகளைப் பட்டியலிடுகிறது. இது ஒருபோதும் நோய் கண்டறிதலோ அல்லது மருந்து பரிந்துரையோ செய்யாது.',
    'ai.analyzeButton': 'தமிழ் & ஆங்கில விளக்கம் உருவாக்கவும்',
    'ai.analyzing': 'Gemini AI மூலம் மருத்துவ அறிக்கை பகுப்பாய்வு செய்யப்படுகிறது...',
    'ai.tabBilingual': 'இருமொழி (EN + தமிழ்)',
    'ai.tabEnglish': 'English',
    'ai.tabTamil': 'தமிழ் (Tamil)',
    'ai.termsTitle': 'மருத்துவச் சொற்களின் எளிய விளக்கம்',
    'ai.sectionsTitle': 'அறிக்கையின் முக்கிய பகுதிகள்',
    'ai.doctorQuestionsTitle': 'உங்கள் மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்',
    'ai.extractedTitle': 'அறிக்கையிலிருந்து எடுக்கப்பட்ட முக்கிய விவரங்கள்',

    // Consents & Emergency QR
    'consent.title': 'நோயாளி கட்டுப்பாட்டு அனுமதி மேலாண்மை',
    'consent.subtitle':
      'ஒவ்வொரு அணுகல் கோரிக்கையையும் மதிப்பாய்வு செய்து, குறிப்பிட்ட பிரிவுகளை மட்டும் அனுமதிக்கவும் அல்லது எந்த நேரத்திலும் ரத்து செய்யவும்.',
    'consent.approveSelected': 'தேர்ந்தெடுத்த பிரிவுகளை அனுமதிக்கவும்',
    'consent.reject': 'கோரிக்கையை நிராகரிக்கவும்',
    'consent.revoke': 'அணுகலை உடனே ரத்து செய்',
    'qr.title': 'அவசரகால QR அணுகல் கட்டுப்பாடு',
    'qr.subtitle':
      'காலாவதியாகும் மற்றும் ரத்து செய்யக்கூடிய பாதுகாப்பான அவசரகால QR குறியீட்டை உருவாக்கவும். முழு மருத்துவ வரலாறு ஒருபோதும் காட்டப்படாது.',
  },
};

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem('mediprofile_lang');
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem('mediprofile_lang', lang);
    } catch {
      // ignore storage errors in restricted iframes
    }
  };

  const t = (key: string, fallback?: string) => {
    return TRANSLATIONS[language][key] || TRANSLATIONS.en[key] || fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
