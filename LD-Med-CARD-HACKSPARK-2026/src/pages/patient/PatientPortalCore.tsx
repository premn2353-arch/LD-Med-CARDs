import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Download,
  FileText,
  Pill,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, downloadAuthorizedRecordFile, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadMediIdCardPdf, downloadPrescriptionPdf } from '../../utils/pdfExport';

const RECORD_CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'consultation', label: 'Consultations' },
  { value: 'illness', label: 'Illnesses' },
  { value: 'surgery', label: 'Surgeries' },
  { value: 'admission', label: 'Admissions' },
  { value: 'lab_report', label: 'Lab Reports' },
  { value: 'diagnostic_report', label: 'Diagnostic Reports' },
  { value: 'vaccination', label: 'Vaccinations' },
  { value: 'family_history', label: 'Family History' },
];

export function PatientDashboardPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/patients/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading your health overview...</div>;
  if (error || !data) return <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error || 'Unable to load dashboard.'}</div>;

  const severeAllergies = (data.allergies || []).filter(
    (a: any) => a.severity === 'severe' || a.severity === 'life_threatening'
  );

  return (
    <div className="space-y-6">
      {/* Welcome & Medi-ID Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-sm text-slate-500">{t('patient.welcomeBack')}</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{data.user.fullName}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
            <span className="font-mono font-semibold text-teal-700">{data.profile?.mediId}</span>
            <span aria-hidden="true">·</span>
            <span>{t('patient.bloodGroup')}: {data.profile?.bloodGroup || 'Not specified'}</span>
            <span aria-hidden="true">·</span>
            <span>{t('patient.profileCompletion')}: <strong className="tabular-nums text-slate-900">{data.profileCompletion}%</strong></span>
          </div>
          <div className="mt-3 w-full max-w-xs h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-teal-600" style={{ width: `${data.profileCompletion}%` }} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/patient/medi-id"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            {t('patient.viewMediId')}
          </Link>
          <Link
            to="/patient/ai-assistant"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {t('patient.explainReport')}
          </Link>
          <Link
            to="/patient/emergency-qr"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            {t('patient.emergencyQr')}
          </Link>
        </div>
      </div>

      {/* Prominent Allergy Alert if severe allergies exist */}
      {severeAllergies.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-900">{t('patient.allergyAlertTitle')}</p>
              <p className="text-sm text-red-800 mt-0.5">
                {severeAllergies.map((a: any) => `${a.allergenName} (${a.severity.replace('_', ' ')})`).join(' · ')}
              </p>
            </div>
          </div>
          <Link to="/patient/allergies" className="text-sm font-semibold text-red-800 hover:underline whitespace-nowrap">
            {t('patient.manageAllergies')}
          </Link>
        </div>
      )}

      {/* Pending Consents Banner */}
      {data.pendingConsents?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-amber-900">
              {data.pendingConsents.length} Pending Record Access Request{data.pendingConsents.length > 1 ? 's' : ''}
            </p>
            <p className="text-sm text-amber-800 mt-0.5">
              {data.pendingConsents[0].requesterName} requested access to{' '}
              {data.pendingConsents[0].requestedCategories.join(', ').replace(/_/g, ' ')}.
            </p>
          </div>
          <Link
            to="/patient/consents"
            className="px-4 py-2 text-sm font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg whitespace-nowrap"
          >
            {t('patient.reviewConsent')}
          </Link>
        </div>
      )}

      {/* KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        {[
          { label: t('patient.kpiRecords'), value: data.summary.totalRecords, to: '/patient/history' },
          { label: t('patient.kpiPrescriptions'), value: data.summary.totalPrescriptions, to: '/patient/prescriptions' },
          { label: t('patient.kpiVisits'), value: data.summary.upcomingAppointments, to: '/patient/appointments' },
          { label: t('patient.kpiConsents'), value: data.summary.activeConsents, to: '/patient/consents' },
        ].map((item) => (
          <Link key={item.label} to={item.to} className="p-5 hover:bg-slate-50 transition-colors">
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{item.value}</p>
          </Link>
        ))}
      </div>

      {/* Two-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Recent Medical Records</h3>
            <Link to="/patient/history" className="text-xs font-medium text-sky-800 hover:underline">View all</Link>
          </div>
          {data.recentRecords.length === 0 ? (
            <p className="text-sm text-slate-500">No medical records recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentRecords.map((r: any) => (
                <div key={r.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    <span className="capitalize">{r.category.replace(/_/g, ' ')}</span> ·{' '}
                    <span className="font-mono">{r.recordDate}</span> ·{' '}
                    {r.isClinicallyVerified ? `Verified (${r.doctorName || 'Clinician'})` : 'Patient Entered'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Upcoming Appointments</h3>
            <Link to="/patient/appointments" className="text-xs font-medium text-sky-800 hover:underline">Manage</Link>
          </div>
          {data.upcomingAppointments.length === 0 ? (
            <div className="text-sm text-slate-500">
              No upcoming appointments.{' '}
              <Link to="/patient/appointments" className="text-sky-800 font-medium hover:underline">
                Book a verified doctor
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.upcomingAppointments.map((a: any) => (
                <div key={a.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{a.doctorName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {a.specialization} · {a.hospitalName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">{a.date}</p>
                    <p className="text-xs text-teal-700 capitalize">{a.timeSlot} · {a.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Prescriptions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-semibold text-slate-900">Recent Digital Prescriptions</h3>
          <Link to="/patient/prescriptions" className="text-xs font-medium text-sky-800 hover:underline">View all</Link>
        </div>
        {data.recentPrescriptions.length === 0 ? (
          <p className="text-sm text-slate-500">No prescriptions issued yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentPrescriptions.map((rx: any) => (
              <div key={rx.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{rx.diagnosis}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prescribed by {rx.doctorName} · <span className="font-mono">{rx.prescriptionDate}</span> ·{' '}
                    {rx.medications.length} medication{rx.medications.length > 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadPrescriptionPdf(rx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PatientMediIdPage() {
  const [card, setCard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/patients/medi-id')
      .then((res) => setCard(res.data.card))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading your Digital Medical Identity Card...</div>;
  if (!card) return <div className="text-sm text-red-700">Unable to load Medi-ID card.</div>;

  const initials = card.fullName
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Digital Medical Identity Card</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Carry this card digitally or in print. Private medical history is never stored inside the card.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadMediIdCardPdf(card)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            <Printer className="w-4 h-4" />
            Print Card
          </button>
        </div>
      </div>

      {/* Identity Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-sky-900 text-white px-7 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-lg font-bold tracking-tight">LD Med-CARD</p>
            <p className="text-xs text-sky-200 mt-0.5">Lifetime Digital Med Card</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-sky-200">Issued Date</p>
            <p className="font-mono text-sm font-medium tabular-nums">{card.cardIssuedAt}</p>
          </div>
        </div>

        <div className="p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          <div className="sm:col-span-8 space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center font-display text-xl font-bold text-sky-900 shrink-0">
                {initials}
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-slate-900">{card.fullName}</p>
                <p className="font-mono text-base font-semibold text-teal-700 mt-0.5 tabular-nums">{card.mediId}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Date of Birth</p>
                <p className="font-mono text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">{card.dateOfBirth}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Blood Group</p>
                <p className="text-sm font-bold text-red-700 mt-0.5">{card.bloodGroup}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Emergency Contact</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {card.emergencyContactName} · <span className="font-mono">{card.emergencyContactPhone}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="sm:col-span-4 flex flex-col items-center justify-center border-t sm:border-t-0 sm:border-l border-slate-100 pt-5 sm:pt-0 sm:pl-6">
            <img src={card.qrDataUrl} alt="Medi-ID QR Code" className="w-40 h-40 rounded-lg border border-slate-200 p-1 bg-white" />
            <p className="text-xs text-slate-600 text-center mt-2.5">
              {card.hasActiveEmergencyQr
                ? 'Active Revocable Emergency QR'
                : 'Identity Reference QR (Generate Emergency QR for responder view)'}
            </p>
          </div>
        </div>

        <div className="px-7 py-3.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
          Privacy Guarantee: Scanning this card never exposes full clinical history. Doctors must request and receive
          explicit patient consent.
        </div>
      </div>

      {!card.hasActiveEmergencyQr && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 no-print">
          <p className="text-sm text-slate-700">
            No active Emergency QR token is linked yet. Configure what responders can see during an emergency.
          </p>
          <Link to="/patient/emergency-qr" className="text-sm font-semibold text-sky-800 hover:underline">
            Configure Emergency QR
          </Link>
        </div>
      )}
    </div>
  );
}

export function PatientProfilePage() {
  const { refreshSession } = useAuth();
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/patients/profile').then((res) => {
      const { user, profile } = res.data;
      setForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        dateOfBirth: profile?.dateOfBirth || '',
        gender: profile?.gender || '',
        bloodGroup: profile?.bloodGroup || '',
        address: profile?.address || '',
        emergencyContactName: profile?.emergencyContactName || '',
        emergencyContactPhone: profile?.emergencyContactPhone || '',
        emergencyContactRelation: profile?.emergencyContactRelation || '',
        criticalMedicalInfo: profile?.criticalMedicalInfo || '',
        emergencyInstructions: profile?.emergencyInstructions || '',
      });
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    setError('');
    try {
      await api.put('/patients/profile', form);
      await refreshSession();
      setStatusMsg('Profile updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="text-sm text-slate-500">Loading profile...</div>;

  return (
    <form onSubmit={handleSave} className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">Personal & Emergency Profile</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Keep your emergency contact and critical medical instructions accurate.
        </p>
      </div>

      {statusMsg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{statusMsg}</div>}
      {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Mobile Number</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
          <input
            type="date"
            value={form.dateOfBirth}
            onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Not specified</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Non-binary">Non-binary</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Blood Group</label>
          <select
            value={form.bloodGroup}
            onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Not specified</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Name</label>
          <input
            type="text"
            value={form.emergencyContactName}
            onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Phone</label>
          <input
            type="tel"
            value={form.emergencyContactPhone}
            onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Relationship</label>
          <input
            type="text"
            value={form.emergencyContactRelation}
            onChange={(e) => setForm({ ...form, emergencyContactRelation: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Critical Medical Information (for Emergency QR if enabled)
          </label>
          <textarea
            rows={2}
            value={form.criticalMedicalInfo}
            onChange={(e) => setForm({ ...form, criticalMedicalInfo: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Responder Instructions</label>
          <textarea
            rows={2}
            value={form.emergencyInstructions}
            onChange={(e) => setForm({ ...form, emergencyInstructions: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 disabled:opacity-60 rounded-lg"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}

export function PatientHistoryPage({ reportsOnly = false }: { reportsOnly?: boolean }) {
  const { t } = useLanguage();
  const [records, setRecords] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [timelineCounts, setTimelineCounts] = useState<any>(null);
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(reportsOnly ? 'lab_report' : 'consultation');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().slice(0, 10));
  const [hospitalName, setHospitalName] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      if (reportsOnly) {
        const { data } = await api.get('/patients/records');
        setRecords(data.records || []);
      } else {
        const [recRes, tlRes] = await Promise.all([api.get('/patients/records'), api.get('/patients/timeline')]);
        setRecords(recRes.data.records || []);
        setTimeline(tlRes.data.timeline || []);
        setTimelineCounts(tlRes.data.counts || null);
      }
    } finally {
      setLoading(false);
    }
  }, [reportsOnly]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('recordDate', recordDate);
      formData.append('hospitalName', hospitalName);
      formData.append('description', description);
      if (file) formData.append('file', file);

      await api.post('/records', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setTitle('');
      setDescription('');
      setHospitalName('');
      setFile(null);
      setShowAdd(false);
      await loadRecords();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/records/${id}`);
    await loadRecords();
  };

  const visibleReports = records.filter(
    (r) => r.category === 'lab_report' || r.category === 'diagnostic_report' || Boolean(r.attachment)
  );

  const visibleTimeline = timeline.filter((item) => {
    if (timelineFilter === 'all') return true;
    return item.eventType === timelineFilter || item.category === timelineFilter;
  });

  const timelineFilters = [
    { id: 'all', label: `All Events${timelineCounts ? ` (${timelineCounts.total})` : ''}` },
    { id: 'record', label: `Clinical & Lab Records${timelineCounts ? ` (${timelineCounts.records})` : ''}` },
    { id: 'prescription', label: `Prescriptions${timelineCounts ? ` (${timelineCounts.prescriptions})` : ''}` },
    { id: 'allergy', label: `Allergies${timelineCounts ? ` (${timelineCounts.allergies})` : ''}` },
    { id: 'medication', label: `Medications${timelineCounts ? ` (${timelineCounts.medications})` : ''}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            {reportsOnly ? 'Medical Reports & Document Vault' : t('timeline.title')}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {reportsOnly
              ? 'Upload PDF, PNG, or JPG diagnostic documents stored privately behind consent-checked endpoints.'
              : t('timeline.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
        >
          <Upload className="w-4 h-4" />
          {showAdd ? 'Close Form' : reportsOnly ? 'Upload Report' : t('timeline.addEntry')}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleUpload} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <p className="text-sm font-semibold text-slate-900">
            Add Personal Record / Document (labeled as Patient Reported until verified by a clinician)
          </p>
          {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Record Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Complete Blood Count Lab Report"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {RECORD_CATEGORIES.filter((c) => c.value !== 'all').map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Record Date</label>
              <input
                type="date"
                required
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Hospital / Lab Name (optional)</label>
              <input
                type="text"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Summary / Notes</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Attach Document (PDF, PNG, JPG — max 5 MB)
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-sm text-slate-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            {submitting ? 'Uploading...' : 'Save Record'}
          </button>
        </form>
      )}

      {!reportsOnly && (
        <div className="flex flex-wrap gap-1.5">
          {timelineFilters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTimelineFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                timelineFilter === f.id
                  ? 'bg-sky-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500">Loading timeline...</div>
      ) : reportsOnly ? (
        visibleReports.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            No diagnostic or lab reports uploaded yet.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleReports.map((rec) => (
              <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700 tabular-nums">{rec.recordDate}</span>
                      <span>·</span>
                      <span className="capitalize">{rec.category.replace(/_/g, ' ')}</span>
                      <span>·</span>
                      <span className={rec.isClinicallyVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-medium'}>
                        {rec.isClinicallyVerified ? 'Clinically Verified' : 'Patient Reported (Unverified)'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">{rec.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{rec.description}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      {rec.doctorName ? `Clinician: ${rec.doctorName}` : 'Self-logged entry'}
                      {rec.hospitalName ? ` · ${rec.hospitalName}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/patient/ai-assistant?recordId=${encodeURIComponent(rec.id)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-lg whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {t('timeline.explainWithAi')}
                    </Link>
                    {rec.attachment && (
                      <button
                        type="button"
                        onClick={() => downloadAuthorizedRecordFile(rec.id, rec.attachment.originalName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {rec.attachment.originalName}
                      </button>
                    )}
                    {!rec.isClinicallyVerified && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rec.id)}
                        className="p-2 text-slate-400 hover:text-red-700 rounded-lg"
                        title="Delete patient-entered record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : visibleTimeline.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No matching timeline events found.
        </div>
      ) : (
        <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
          {visibleTimeline.map((item) => {
            const matchedRecord = item.eventType === 'record' ? records.find((r) => r.id === item.sourceId) : null;
            return (
              <div key={item.id} className="relative bg-white border border-slate-200 rounded-xl p-5">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[31px] top-6 w-3 h-3 rounded-full border-2 border-white ${
                    item.eventType === 'allergy'
                      ? 'bg-red-600'
                      : item.eventType === 'prescription'
                        ? 'bg-sky-800'
                        : item.eventType === 'medication'
                          ? 'bg-teal-600'
                          : 'bg-slate-600'
                  }`}
                />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">{item.date}</span>
                      <span>·</span>
                      <span className="capitalize font-medium text-sky-900">{item.category.replace(/_/g, ' ')}</span>
                      <span>·</span>
                      <span className={item.verified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-medium'}>
                        {item.verified ? 'Clinically Verified' : 'Patient Reported'}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.eventType === 'record' && (
                      <Link
                        to={`/patient/ai-assistant?recordId=${encodeURIComponent(item.sourceId)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-lg whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {t('timeline.explainWithAi')}
                      </Link>
                    )}
                    {matchedRecord?.attachment && (
                      <button
                        type="button"
                        onClick={() => downloadAuthorizedRecordFile(matchedRecord.id, matchedRecord.attachment.originalName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {matchedRecord.attachment.originalName}
                      </button>
                    )}
                    {matchedRecord && !matchedRecord.isClinicallyVerified && (
                      <button
                        type="button"
                        onClick={() => handleDelete(matchedRecord.id)}
                        className="p-2 text-slate-400 hover:text-red-700 rounded-lg"
                        title="Delete patient-entered record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PatientPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/prescriptions')
      .then((res) => setPrescriptions(res.data.prescriptions || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Digital Prescriptions</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Prescriptions authored digitally by authorized clinicians. Download official PDF copies anytime.
        </p>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Loading prescriptions...</div>
      ) : prescriptions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No digital prescriptions on file yet.
        </div>
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <div key={rx.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    Authored by <strong className="text-slate-800">{rx.doctorName}</strong>
                    {rx.doctorQualification ? ` (${rx.doctorQualification})` : ''} · {rx.hospitalName} ·{' '}
                    <span className="font-mono">{rx.prescriptionDate}</span>
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-slate-900">{rx.diagnosis}</h3>
                  {rx.clinicalNotes && <p className="mt-1 text-sm text-slate-600">{rx.clinicalNotes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => downloadPrescriptionPdf(rx)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Medication</th>
                      <th className="py-2 pr-4 font-medium">Dosage</th>
                      <th className="py-2 pr-4 font-medium">Frequency</th>
                      <th className="py-2 pr-4 font-medium">Duration</th>
                      <th className="py-2 font-medium">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rx.medications.map((m: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-900">{m.medicineName}</td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{m.dosage}</td>
                        <td className="py-2.5 pr-4 text-slate-700">{m.frequency}</td>
                        <td className="py-2.5 pr-4 text-slate-700">{m.duration}</td>
                        <td className="py-2.5 text-slate-600">{m.instructions || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PatientAllergiesPage() {
  const [allergies, setAllergies] = useState<any[]>([]);
  const [allergenName, setAllergenName] = useState('');
  const [severity, setSeverity] = useState('moderate');
  const [reaction, setReaction] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/patients/allergies').then((res) => setAllergies(res.data.allergies || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/patients/allergies', { allergenName, severity, reaction, notes });
      setAllergenName('');
      setReaction('');
      setNotes('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleRemove = async (id: string) => {
    await api.delete(`/patients/allergies/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Allergies & Adverse Reactions</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Allergies are displayed prominently to consented clinicians and included on your Emergency QR if enabled.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <p className="text-sm font-semibold text-slate-900">Log an Allergy</p>
        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            placeholder="Allergen (e.g., Latex, Aspirin)"
            value={allergenName}
            onChange={(e) => setAllergenName(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
            <option value="life_threatening">Life Threatening</option>
          </select>
          <input
            type="text"
            required
            placeholder="Reaction (e.g., Hives, Anaphylaxis)"
            value={reaction}
            onChange={(e) => setReaction(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Optional clinical notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
          >
            Add Allergy
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {allergies.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            No allergies logged.
          </div>
        ) : (
          allergies.map((a) => (
            <div
              key={a.id}
              className={`border rounded-xl p-5 flex items-start justify-between gap-4 ${
                a.severity === 'life_threatening' || a.severity === 'severe'
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold capitalize ${
                      a.severity === 'life_threatening' || a.severity === 'severe'
                        ? 'text-red-700'
                        : a.severity === 'moderate'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {a.severity.replace('_', ' ')} severity
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">
                    {a.verificationStatus === 'clinically_verified'
                      ? `Clinically Verified (${a.verifiedByDoctorName || 'Physician'})`
                      : 'Patient Reported'}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-slate-500">{a.recordedDate}</span>
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900">{a.allergenName}</h3>
                <p className="mt-1 text-sm text-slate-700">Reaction: {a.reaction}</p>
                {a.notes && <p className="mt-1 text-xs text-slate-600">{a.notes}</p>}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(a.id)}
                className="p-2 text-slate-400 hover:text-red-700 rounded-lg"
                title="Remove allergy"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
