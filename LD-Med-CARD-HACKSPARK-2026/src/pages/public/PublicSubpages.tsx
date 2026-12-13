import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Phone, QrCode, ShieldAlert, ShieldCheck } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../../components/PublicNavbar';
import { api, extractErrorMessage } from '../../services/api';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />
      <main className="max-w-5xl mx-auto px-6 py-14">
        <p className="text-sm font-medium text-teal-700">About LD Med-CARD · Lifetime Digital Med Cards</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
          Solving fragmented healthcare records with a single patient-controlled medical identity
        </h1>
        <p className="mt-5 text-base text-slate-600 leading-relaxed">
          Across clinics, diagnostic labs, and multi-specialty hospitals, critical patient information remains
          locked inside disconnected folders and paper prescriptions. Patients struggle to recall medication
          dosages, clinicians repeat diagnostic tests, and emergency responders often lack vital allergy or blood
          group details during the golden hour.
        </p>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">Core Architectural Principle</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              The patient owns and governs access to their health timeline. Neither a Medi-ID number nor a printed
              QR code grants open access to private records. Every clinician view requires time-bound, category-scoped
              consent verified on the server and recorded in an immutable audit trail.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">Interoperability & Honesty</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Clinical entries are modeled with HL7 FHIR-aligned resource metadata (Condition, Procedure, Encounter,
              MedicationRequest, DiagnosticReport, AllergyIntolerance) to prepare for future exchange standards. All
              accounts and records in this demonstration use synthetic data only.
            </p>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function FeaturesPage() {
  const modules = [
    {
      num: '01.',
      title: 'Unique Medi-ID & Digital Identity Card',
      body: 'Automatic collision-checked identity issuance (MP-2026-XXXXXX) with downloadable PDF card, print mode, blood group, emergency contact, and non-exposing QR reference.',
    },
    {
      num: '02.',
      title: 'Patient-Controlled Consent Engine',
      body: 'Doctors and hospitals request category-specific, time-limited access. Patients approve, restrict categories, reject, or revoke access instantaneously.',
    },
    {
      num: '03.',
      title: 'Revocable & Expiring Emergency QR System',
      body: 'Cryptographically random tokens let responders see only patient-approved emergency details (allergies, blood group, emergency contact, critical notes) while notifying the patient.',
    },
    {
      num: '04.',
      title: 'Structured Longitudinal Medical History',
      body: '11 clinical categories spanning illnesses, surgeries, consultations, lab/diagnostic reports, and vaccinations—clearly distinguishing clinically verified entries from patient-uploaded notes.',
    },
    {
      num: '05.',
      title: 'Digital Prescriptions & Medication Tracking',
      body: 'Consented clinicians author structured prescriptions with dosage, frequency, and duration, downloadable as formatted PDFs and automatically synchronized to active medications.',
    },
    {
      num: '06.',
      title: 'Conflict-Free Appointment Management',
      body: 'Patients browse verified doctors and book open slots with server-side double-booking prevention; doctors and hospitals confirm, complete, or reschedule.',
    },
    {
      num: '07.',
      title: 'Private Medical Document Vault',
      body: 'Validated PDF/PNG/JPG uploads stored privately on disk with path-confinement checks and served exclusively via authorized download endpoints.',
    },
    {
      num: '08.',
      title: 'Administrator Verification & Audit Trail',
      body: 'Credential verification queue for doctors and hospitals, real-time database metrics, account suspension controls, and comprehensive access logs.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />
      <main className="max-w-6xl mx-auto px-6 py-14">
        <p className="text-sm font-medium text-sky-800">Platform Capabilities</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-900">
          Complete, integrated healthcare identity modules
        </h1>
        <p className="mt-3 text-base text-slate-600 max-w-2xl">
          Every module below is backed by real REST APIs, server-side authorization, persistent storage, and
          role-specific web and Android mobile interfaces.
        </p>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {modules.map((m) => (
            <div key={m.num} className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="font-mono text-xs font-medium text-teal-700">{m.num}</p>
              <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900">{m.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{m.body}</p>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    {
      step: 'Step 1',
      title: 'Patient registers and receives a unique Medi-ID',
      detail:
        'Registration hashes credentials with bcrypt, creates a unique MP-2026-XXXXXX identifier, and initializes the patient vault and downloadable Digital Medical Identity Card.',
    },
    {
      step: 'Step 2',
      title: 'Patient configures selective Emergency QR access',
      detail:
        'Using field-level checkboxes, the patient decides whether responders may view blood group, allergies, emergency contact, or instructions, and sets token expiry. Tokens can be revoked in one click.',
    },
    {
      step: 'Step 3',
      title: 'Verified doctor searches Medi-ID and requests consent',
      detail:
        'Searching by Medi-ID reveals only identity confirmation—never private medical history. The doctor submits a purpose-bound request specifying required record categories and access duration.',
    },
    {
      step: 'Step 4',
      title: 'Patient approves, narrows, or revokes access',
      detail:
        'The patient receives an in-app alert, reviews requested categories, adjusts permitted scopes or duration, and approves. Every view, download, or prescription is logged in the patient Access History.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />
      <main className="max-w-4xl mx-auto px-6 py-14">
        <p className="text-sm font-medium text-teal-700">Consent & Access Workflow</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-900">
          How LD Med-CARD protects clinical privacy
        </h1>

        <div className="mt-10 space-y-4">
          {steps.map((s) => (
            <div key={s.step} className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-semibold text-sky-800">{s.step}</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">{s.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            to="/register"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            Register an Account
          </Link>
          <Link
            to="/login"
            className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
          >
            Sign In to Demo Portals
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmittedMsg('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/public/contact', { name, email, organization, message });
      setSubmittedMsg(data.message || 'Your message has been submitted.');
      setName('');
      setEmail('');
      setOrganization('');
      setMessage('');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />
      <main className="max-w-4xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5">
          <p className="text-sm font-medium text-teal-700">Contact & Hackathon Support</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">Get in touch with the team</h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Questions about LD Med-CARD (Lifetime Digital Med Cards) architecture, hospital pilot onboarding, or HACKSPARK 2026 evaluation? Send
            an inquiry directly through the form.
          </p>
          <div className="mt-6 space-y-2 text-sm text-slate-600">
            <p className="font-medium text-slate-900">Project Team — LD Med-CARD</p>
            <p>Event: HACKSPARK 2026 National Healthcare Track</p>
            <p>Architecture: React + Vite · Express · MongoDB · Expo Android</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          {submittedMsg && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{submittedMsg}</span>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Organization / Hospital (optional)</label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>
      </main>
      <PublicFooter />
    </div>
  );
}

export function EmergencyViewPage() {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();
  const [manualToken, setManualToken] = useState(token || '');
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!token) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .get(`/emergency/${encodeURIComponent(token)}`)
      .then((res) => setProfile(res.data.emergencyProfile))
      .catch((err) => {
        setProfile(null);
        setError(extractErrorMessage(err, 'Invalid, expired, or revoked emergency QR token.'));
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualToken.trim();
    if (!cleaned) return;
    const extracted = cleaned.includes('/emergency/') ? cleaned.split('/emergency/')[1] : cleaned;
    navigate(`/emergency/${encodeURIComponent(extracted)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicNavbar />
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
          <ShieldAlert className="w-5 h-5" />
          <span>LD Med-CARD Emergency Responder Access</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
          Emergency Medical Summary
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Displays only the fields explicitly permitted by the patient. Every lookup is logged and triggers a patient
          notification.
        </p>

        <form onSubmit={handleLookup} className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            placeholder="Enter or paste Emergency QR token (emg_...)"
            className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            Validate Token
          </button>
        </form>

        {loading && (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            Validating revocable emergency token...
          </div>
        )}

        {error && !loading && (
          <div className="mt-8 bg-red-50 border border-red-200 rounded-xl p-6 text-red-800">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Emergency Access Unavailable</span>
            </div>
            <p className="mt-2 text-sm">{error}</p>
          </div>
        )}

        {profile && !loading && (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-300">Patient Identity</p>
                <h2 className="font-display text-2xl font-bold mt-0.5">{profile.patientName}</h2>
                <p className="font-mono text-sm text-teal-300 mt-1">{profile.mediId}</p>
              </div>
              {profile.bloodGroup && (
                <div className="text-right">
                  <p className="text-xs text-slate-300">Blood Group</p>
                  <p className="font-display text-3xl font-bold text-red-400 mt-0.5">{profile.bloodGroup}</p>
                </div>
              )}
            </div>

            <div className="p-6 space-y-6">
              {profile.emergencyContact && (
                <div className="pb-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Emergency Contact</p>
                    <p className="text-base font-semibold text-slate-900 mt-0.5">
                      {profile.emergencyContact.name}{' '}
                      {profile.emergencyContact.relation ? `(${profile.emergencyContact.relation})` : ''}
                    </p>
                    <p className="font-mono text-sm text-sky-800 mt-0.5">{profile.emergencyContact.phone}</p>
                  </div>
                  <a
                    href={`tel:${profile.emergencyContact.phone}`}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                  >
                    <Phone className="w-4 h-4" />
                    Call Emergency Contact
                  </a>
                </div>
              )}

              {profile.allergies !== null && (
                <div className="pb-5 border-b border-slate-200">
                  <p className="text-xs font-semibold text-red-700">Known Allergies</p>
                  {profile.allergies.length === 0 ? (
                    <p className="mt-1.5 text-sm text-slate-600">No allergies recorded.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {profile.allergies.map((a: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-lg bg-red-50 border border-red-200">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-red-900">{a.allergenName}</span>
                            <span className="text-xs font-semibold text-red-700 capitalize">
                              {String(a.severity).replace('_', ' ')} · {a.verificationStatus === 'clinically_verified' ? 'Clinically Verified' : 'Patient Reported'}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-red-800">Reaction: {a.reaction}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {profile.criticalMedicalInfo !== null && (
                <div className="pb-5 border-b border-slate-200">
                  <p className="text-xs font-medium text-slate-500">Critical Medical Information</p>
                  <p className="mt-1.5 text-sm text-slate-900 leading-relaxed">{profile.criticalMedicalInfo}</p>
                </div>
              )}

              {profile.emergencyInstructions !== null && (
                <div className="pb-5 border-b border-slate-200">
                  <p className="text-xs font-medium text-slate-500">Emergency Instructions</p>
                  <p className="mt-1.5 text-sm text-slate-900 leading-relaxed">{profile.emergencyInstructions}</p>
                </div>
              )}

              <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-800">{profile.privacyNotice}</p>
                  <p className="mt-1 font-mono text-slate-500">
                    Access logged at {new Date(profile.accessedAt).toLocaleString()} · Token valid until{' '}
                    {new Date(profile.expiresAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
