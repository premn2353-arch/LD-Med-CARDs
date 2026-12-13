import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Download, Lock, QrCode, ShieldCheck, Stethoscope, Building2, UserCheck } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../../components/PublicNavbar';
import { api } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

interface LiveStats {
  patients: number;
  verifiedDoctors: number;
  verifiedHospitals: number;
  medicalRecords: number;
  activeConsents: number;
}

export function LandingPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [emergencyCode, setEmergencyCode] = useState('');

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null));
  }, []);

  const handleEmergencyLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emergencyCode.trim();
    if (!trimmed) return;
    const token = trimmed.includes('/emergency/') ? trimmed.split('/emergency/')[1] : trimmed;
    navigate(`/emergency/${encodeURIComponent(token)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />

      {/* Hero Section: Balanced 2-Column Architectural Split */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-teal-700">{t('hero.eyebrow')}</p>
            <h1
              className="mt-4 font-display font-bold tracking-tight text-slate-900 leading-[1.1]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
            >
              {t('hero.title')}
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">{t('hero.subtitle')}</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg transition-colors whitespace-nowrap"
              >
                {t('hero.createId')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                {t('hero.exploreDemo')}
              </Link>
              <a
                href="/api/project/download-zip"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-800 hover:text-sky-900 underline-offset-4 hover:underline whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                {t('hero.downloadZip')}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
              <img
                src="/src/assets/images/hero_medical_identity_1797151585017.jpg"
                alt="Modern hospital consultation atrium with physician holding digital patient tablet"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6 text-white">
                <p className="font-mono text-xs text-teal-300">Example Identity · MP-2026-000101 · EN & தமிழ்</p>
                <p className="mt-1 text-sm font-medium text-white/95">
                  Zero unrestricted access: A Medi-ID or QR code never unlocks private history without explicit patient authorization.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Live Database Metrics Strip */}
        <div className="mt-12 bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs text-slate-500">{t('stats.patients')}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats ? stats.patients : '—'}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">{t('stats.doctors')}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats ? stats.verifiedDoctors : '—'}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">{t('stats.hospitals')}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats ? stats.verifiedHospitals : '—'}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500">{t('stats.records')}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {stats ? stats.medicalRecords : '—'}
            </p>
          </div>
          <div className="p-5 col-span-2 lg:col-span-1">
            <p className="text-xs text-slate-500">{t('stats.consents')}</p>
            <p className="mt-1 font-display text-2xl font-bold text-teal-700 tabular-nums">
              {stats ? stats.activeConsents : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Core Capabilities — Asymmetric Editorial Bento */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-sky-800">Architecture & Core Capabilities</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
            Designed around patient sovereignty, clinical clarity, and emergency speed
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1: Wide feature with photo */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-60 bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/feature_emergency_qr_1797151584920.jpg"
                alt="Digital medical identity card beside smartphone emergency view"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-teal-700">01. Privacy-First Emergency Access</p>
                <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-900">
                  Revocable, Expiring Emergency QR Tokens
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Patients generate cryptographically random tokens that disclose only explicitly selected
                  emergency fields—blood group, severe allergies, emergency contact, and critical instructions—while
                  logging every responder scan and alerting the patient immediately.
                </p>
              </div>
              <form onSubmit={handleEmergencyLookup} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={emergencyCode}
                  onChange={(e) => setEmergencyCode(e.target.value)}
                  placeholder="Paste emergency token or URL to test responder view..."
                  className="flex-1 px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4" />
                  Verify Token
                </button>
              </form>
            </div>
          </div>

          {/* Card 2: Consent architecture */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="h-60 bg-slate-100 overflow-hidden">
              <img
                src="/src/assets/images/feature_clinical_workspace_1797151585744.jpg"
                alt="Physician consultation workstation with organized clinical records"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1">
              <p className="text-xs font-medium text-sky-800">02. Granular Consent Engine</p>
              <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-900">
                Server-Enforced Record Permissions
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Clinicians look up a Medi-ID and request access to specific categories (Medical History,
                Prescriptions, Lab Reports, Allergies, Medications) for a fixed duration. Patients approve, narrow
                categories, reject, or revoke access at any moment—enforced at every API route.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Dedicated Role Portals */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: UserCheck,
              title: 'Patient Portal',
              desc: 'Medi-ID PDF card, unified history timeline, prescriptions, private document uploads, allergies, appointments, emergency QR, and consent revocation.',
            },
            {
              icon: Stethoscope,
              title: 'Doctor Portal',
              desc: 'Medi-ID lookup, consent request workflow, authorized patient viewer, digital prescription authoring, clinical records, and appointment schedule.',
            },
            {
              icon: Building2,
              title: 'Hospital Portal',
              desc: 'Facility verification, affiliated doctor onboarding, department directory, hospital appointments, institutional access requests, and activity analytics.',
            },
            {
              icon: ShieldCheck,
              title: 'Administrator Console',
              desc: 'Live database metrics, doctor and hospital credential verification queue, account suspension controls, full audit trail monitoring, and platform settings.',
            },
          ].map((role) => {
            const Icon = role.icon;
            return (
              <div key={role.title} className="bg-white border border-slate-200 rounded-xl p-6">
                <Icon className="w-5 h-5 text-sky-800" />
                <h3 className="mt-3 font-display text-base font-semibold text-slate-900">{role.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{role.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security & Interoperability Strip */}
      <section className="max-w-7xl mx-auto px-6 py-14 border-t border-slate-200">
        <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-2 text-sm font-medium text-teal-700">
              <Lock className="w-4 h-4" />
              <span>Defense-in-Depth Security & FHIR-Aligned Data Design</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Built for real-world clinical trust without overclaiming regulatory compliance
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Every password is hashed with bcrypt, API sessions use signed revocable JWTs, private medical
              documents are validated and confined on disk behind consent-checked download endpoints, and all
              clinical entries record FHIR resource types (Condition, Encounter, MedicationRequest,
              DiagnosticReport, AllergyIntolerance) for future interoperability.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg transition-colors"
            >
              Launch Live Demo
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/how-it-works"
              className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Review Consent Workflow
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
