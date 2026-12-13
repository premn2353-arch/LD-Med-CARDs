import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Download,
  FilePlus,
  FileText,
  FolderCheck,
  LayoutDashboard,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';
import { api, downloadAuthorizedRecordFile, extractErrorMessage } from '../../services/api';
import { downloadPrescriptionPdf } from '../../utils/pdfExport';
import { SharedNotificationsPage } from '../patient/PatientPortalExtended';
import { useLanguage } from '../../context/LanguageContext';

export const DOCTOR_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', labelKey: 'dnav.dashboard', to: '/doctor/dashboard', icon: LayoutDashboard },
  { label: 'Patient Search', labelKey: 'dnav.search', to: '/doctor/search', icon: Search },
  { label: 'Access Requests', labelKey: 'dnav.accessRequests', to: '/doctor/access-requests', icon: ShieldCheck },
  { label: 'Authorized Records', labelKey: 'dnav.records', to: '/doctor/records', icon: FolderCheck },
  { label: 'Prescriptions', labelKey: 'dnav.prescriptions', to: '/doctor/prescriptions', icon: FileText },
  { label: 'Appointments', labelKey: 'dnav.appointments', to: '/doctor/appointments', icon: Calendar },
  { label: 'Profile', labelKey: 'dnav.profile', to: '/doctor/profile', icon: User },
  { label: 'Notifications', labelKey: 'dnav.notifications', to: '/doctor/notifications', icon: Bell },
];

export function DoctorShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <PortalLayout
      portalTitle={t('portal.doctor')}
      roleLabel={t('role.doctor')}
      navItems={DOCTOR_NAV_ITEMS}
      notificationPath="/doctor/notifications"
    >
      {children}
    </PortalLayout>
  );
}

export function DoctorDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/doctors/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <div className="text-sm text-slate-500">Loading clinician dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700">
            {data.profile?.specialization} · {data.profile?.hospitalAffiliation} ·{' '}
            <span className="capitalize">{data.profile?.verificationStatus}</span>
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{data.user.fullName}</h2>
          <p className="text-xs font-mono text-slate-500 mt-0.5">Reg. {data.profile?.registrationNumber}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/doctor/search"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            <Search className="w-4 h-4" />
            Search Patient Medi-ID
          </Link>
          <Link
            to="/doctor/prescriptions"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            <FilePlus className="w-4 h-4" />
            New Prescription
          </Link>
        </div>
      </div>

      {data.profile?.verificationStatus !== 'verified' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          Your medical registration is currently <strong>{data.profile?.verificationStatus}</strong>. An administrator
          will review your credentials before listing your profile in the public booking directory.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {[
          { label: 'Authorized Patients', value: data.summary.authorizedPatients, to: '/doctor/records' },
          { label: 'Upcoming Appointments', value: data.summary.totalUpcomingAppointments, to: '/doctor/appointments' },
          { label: 'Pending Consent Requests', value: data.summary.pendingAccessRequests, to: '/doctor/access-requests' },
          { label: 'Prescriptions Issued', value: data.summary.totalPrescriptions, to: '/doctor/prescriptions' },
        ].map((kpi) => (
          <Link key={kpi.label} to={kpi.to} className="p-5 hover:bg-slate-50 transition-colors">
            <p className="text-xs text-slate-500">{kpi.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{kpi.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Upcoming Appointments</h3>
            <Link to="/doctor/appointments" className="text-xs font-medium text-sky-800 hover:underline">Manage</Link>
          </div>
          {data.upcomingAppointments.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming appointments.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.upcomingAppointments.map((a: any) => (
                <div key={a.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{a.patientName}</p>
                    <p className="text-xs font-mono text-teal-700">{a.patientMediId}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{a.reason}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs text-slate-900">{a.date}</p>
                    <p className="text-xs text-slate-600">{a.timeSlot} · <span className="capitalize">{a.status}</span></p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Recent Digital Prescriptions</h3>
            <Link to="/doctor/prescriptions" className="text-xs font-medium text-sky-800 hover:underline">View all</Link>
          </div>
          {data.recentPrescriptions.length === 0 ? (
            <p className="text-sm text-slate-500">No prescriptions authored yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentPrescriptions.map((rx: any) => (
                <div key={rx.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-900">{rx.diagnosis}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{rx.patientMediId}</span> · <span className="font-mono">{rx.prescriptionDate}</span> · {rx.medications.length} med(s)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const REQUEST_CATS = [
  { id: 'medical_history', label: 'Medical History' },
  { id: 'prescriptions', label: 'Prescriptions' },
  { id: 'reports', label: 'Lab & Diagnostic Reports' },
  { id: 'allergies', label: 'Allergies' },
  { id: 'medications', label: 'Medications' },
];

export function DoctorPatientSearchPage() {
  const [mediId, setMediId] = useState('MP-2026-000102');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);

  const [categories, setCategories] = useState<string[]>(['medical_history', 'prescriptions', 'allergies', 'reports']);
  const [purpose, setPurpose] = useState('');
  const [durationHours, setDurationHours] = useState(72);
  const [requestMsg, setRequestMsg] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRequestMsg('');
    setSearching(true);
    try {
      const { data } = await api.get(`/doctors/search?mediId=${encodeURIComponent(mediId)}`);
      setResult(data.patient);
    } catch (err) {
      setResult(null);
      setError(extractErrorMessage(err));
    } finally {
      setSearching(false);
    }
  };

  const toggleCat = (id: string) =>
    setCategories((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setError('');
    setRequestMsg('');
    try {
      await api.post('/doctors/access-request', {
        mediId: result.mediId,
        categories,
        purpose,
        durationHours,
      });
      setRequestMsg(`Consent request sent to ${result.fullName} (${result.mediId}). Patient approval is required before records unlock.`);
      setPurpose('');
      const refreshed = await api.get(`/doctors/search?mediId=${encodeURIComponent(result.mediId)}`);
      setResult(refreshed.data.patient);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Search Patient by Medi-ID</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Lookup confirms patient identity only. Clinical records remain locked until the patient grants consent.
        </p>
      </div>

      <form onSubmit={handleSearch} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          required
          value={mediId}
          onChange={(e) => setMediId(e.target.value)}
          placeholder="Enter Medi-ID (e.g., MP-2026-000101, MP-2026-000102, MP-2026-000103)"
          className="flex-1 px-4 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
        />
        <button
          type="submit"
          disabled={searching}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
        >
          <Search className="w-4 h-4" />
          {searching ? 'Searching...' : 'Search Medi-ID'}
        </button>
      </form>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
      {requestMsg && <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{requestMsg}</div>}

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="font-mono text-xs text-teal-700 font-semibold">{result.mediId}</p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">{result.fullName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consent Status: <strong className="capitalize text-slate-800">{result.consentStatus}</strong>
              </p>
            </div>
            {result.consentStatus === 'approved' && (
              <Link
                to="/doctor/records"
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                Open Authorized Chart
              </Link>
            )}
          </div>

          {result.consentStatus !== 'approved' && (
            <form onSubmit={handleRequestAccess} className="space-y-4">
              <p className="text-sm font-semibold text-slate-900">Request Patient Consent</p>
              <div className="flex flex-wrap gap-4">
                {REQUEST_CATS.map((cat) => (
                  <label key={cat.id} className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categories.includes(cat.id)}
                      onChange={() => toggleCat(cat.id)}
                      className="rounded border-slate-300 text-sky-800"
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Purpose</label>
                  <input
                    type="text"
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="e.g., Consultation follow-up and allergy screening"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Requested Duration</label>
                  <select
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={24}>24 Hours</option>
                    <option value={72}>72 Hours</option>
                    <option value={168}>7 Days</option>
                    <option value={720}>30 Days</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
              >
                Send Consent Request
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function DoctorAccessRequestsPage() {
  const [consents, setConsents] = useState<any[]>([]);

  useEffect(() => {
    api.get('/consents').then((res) => setConsents(res.data.consents || []));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Access Requests</h2>
          <p className="text-sm text-slate-600 mt-0.5">Track consent approvals, expiries, and revocations.</p>
        </div>
        <Link
          to="/doctor/search"
          className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
        >
          New Request
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Patient</th>
              <th className="px-5 py-3 font-medium">Categories</th>
              <th className="px-5 py-3 font-medium">Purpose</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {consents.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-slate-900">{c.patientName}</p>
                  <p className="font-mono text-xs text-teal-700">{c.patientMediId}</p>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  {(c.status === 'approved' ? c.approvedCategories : c.requestedCategories).join(', ').replace(/_/g, ' ')}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs">{c.purpose}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`text-xs font-semibold capitalize ${
                      c.status === 'approved' ? 'text-emerald-700' : c.status === 'pending' ? 'text-amber-700' : 'text-red-700'
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {c.status === 'approved' && (
                    <Link to="/doctor/records" className="text-xs font-semibold text-sky-800 hover:underline">
                      Open Chart
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DoctorAuthorizedRecordsPage() {
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [chart, setChart] = useState<any>(null);
  const [loadingChart, setLoadingChart] = useState(false);

  // Add clinical record form
  const [showAddRec, setShowAddRec] = useState(false);
  const [recForm, setRecForm] = useState({ title: '', category: 'consultation', description: '', recordDate: new Date().toISOString().slice(0, 10) });
  const [recFile, setRecFile] = useState<File | null>(null);

  // Add clinically verified allergy form
  const [showAddAllergy, setShowAddAllergy] = useState(false);
  const [allergyForm, setAllergyForm] = useState({ allergenName: '', severity: 'severe', reaction: '', notes: '' });

  // Inline AI explanation state
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiError, setAiError] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/doctors/patients').then((res) => {
      const list = res.data.patients || [];
      setPatients(list);
      if (list.length > 0) setSelectedId(list[0].patientId);
    });
  }, []);

  const loadChart = useCallback(async (pid: string) => {
    if (!pid) return;
    setLoadingChart(true);
    setError('');
    setAiResult(null);
    setAiError('');
    try {
      const { data } = await api.get(`/doctors/patients/${pid}`);
      setChart(data);
    } catch (err) {
      setChart(null);
      setError(extractErrorMessage(err));
    } finally {
      setLoadingChart(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadChart(selectedId);
  }, [selectedId, loadChart]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    try {
      const fd = new FormData();
      fd.append('patientId', selectedId);
      fd.append('title', recForm.title);
      fd.append('category', recForm.category);
      fd.append('description', recForm.description);
      fd.append('recordDate', recForm.recordDate);
      if (recFile) fd.append('file', recFile);
      await api.post('/records', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setRecForm({ title: '', category: 'consultation', description: '', recordDate: new Date().toISOString().slice(0, 10) });
      setRecFile(null);
      setShowAddRec(false);
      await loadChart(selectedId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleAddVerifiedAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError('');
    try {
      await api.post(`/doctors/patients/${selectedId}/allergies`, allergyForm);
      setAllergyForm({ allergenName: '', severity: 'severe', reaction: '', notes: '' });
      setShowAddAllergy(false);
      await loadChart(selectedId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleAiExplain = async (recordId: string) => {
    setAiLoadingId(recordId);
    setAiError('');
    setAiResult(null);
    try {
      const { data } = await api.post('/ai/explain-report', { recordId });
      setAiResult(data.explanation);
    } catch (err) {
      setAiError(extractErrorMessage(err));
    } finally {
      setAiLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Authorized Patient Records</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Displays only patients with active consent and strictly filters categories approved by the patient.
          </p>
        </div>
        {patients.length > 0 && (
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium"
          >
            {patients.map((p) => (
              <option key={p.patientId} value={p.patientId}>
                {p.fullName} ({p.mediId})
              </option>
            ))}
          </select>
        )}
      </div>

      {patients.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-600">No patients currently share active consent with your account.</p>
          <Link to="/doctor/search" className="inline-block mt-3 text-sm font-semibold text-sky-800 hover:underline">
            Search by Medi-ID and request consent
          </Link>
        </div>
      ) : loadingChart ? (
        <div className="text-sm text-slate-500">Verifying consent and loading patient chart...</div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      ) : (
        chart && (
          <div className="space-y-6">
            {/* Patient Header */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold text-teal-700">{chart.patient.mediId}</p>
                <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">{chart.patient.fullName}</h3>
                <p className="text-xs text-slate-600 mt-1">
                  DOB: <span className="font-mono">{chart.patient.dateOfBirth}</span> · Blood Group:{' '}
                  <strong className="text-red-700">{chart.patient.bloodGroup || 'Unknown'}</strong> · Permitted Scopes:{' '}
                  {chart.consent.approvedCategories.join(', ').replace(/_/g, ' ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {chart.consent.approvedCategories.includes('allergies') && (
                  <button
                    type="button"
                    onClick={() => setShowAddAllergy((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg whitespace-nowrap"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {showAddAllergy ? 'Close Allergy Form' : 'Record Verified Allergy'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddRec((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  {showAddRec ? 'Close Form' : 'Add Consultation / Report'}
                </button>
              </div>
            </div>

            {/* Record Clinically Verified Allergy Form */}
            {showAddAllergy && (
              <form onSubmit={handleAddVerifiedAllergy} className="bg-white border border-red-200 rounded-xl p-6 space-y-4">
                <p className="text-sm font-semibold text-slate-900">
                  Log Clinically Verified Allergy (stamped with your name & medical verification status)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    required
                    placeholder="Allergen (e.g., Cephalosporins)"
                    value={allergyForm.allergenName}
                    onChange={(e) => setAllergyForm({ ...allergyForm, allergenName: e.target.value })}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={allergyForm.severity}
                    onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value })}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                    <option value="life_threatening">Life Threatening</option>
                  </select>
                  <input
                    required
                    placeholder="Documented reaction"
                    value={allergyForm.reaction}
                    onChange={(e) => setAllergyForm({ ...allergyForm, reaction: e.target.value })}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    placeholder="Clinical notes / safe alternative guidance"
                    value={allergyForm.notes}
                    onChange={(e) => setAllergyForm({ ...allergyForm, notes: e.target.value })}
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg whitespace-nowrap">
                    Save Verified Allergy
                  </button>
                </div>
              </form>
            )}

            {/* Prominent Allergy Display */}
            {chart.allergies?.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-red-900">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Documented Allergies — Review Before Prescribing</span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {chart.allergies.map((a: any) => (
                    <div key={a.id} className="bg-white border border-red-200 rounded-lg p-3">
                      <p className="text-sm font-bold text-red-900">
                        {a.allergenName}{' '}
                        <span className="text-xs font-semibold capitalize text-red-700">({a.severity.replace('_', ' ')})</span>
                      </p>
                      <p className="text-xs text-slate-700 mt-0.5">Reaction: {a.reaction}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {a.verificationStatus === 'clinically_verified'
                          ? `Clinically Verified (${a.verifiedByDoctorName || 'Physician'})`
                          : 'Patient Reported'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add Consultation / Report Form */}
            {showAddRec && (
              <form onSubmit={handleAddRecord} className="bg-white border border-sky-200 rounded-xl p-6 space-y-4">
                <p className="text-sm font-semibold text-slate-900">Add Clinically Authored Record</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Record Title"
                    value={recForm.title}
                    onChange={(e) => setRecForm({ ...recForm, title: e.target.value })}
                    className="sm:col-span-2 px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <select
                    value={recForm.category}
                    onChange={(e) => setRecForm({ ...recForm, category: e.target.value })}
                    className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="consultation">Consultation</option>
                    <option value="illness">Diagnosis / Illness</option>
                    <option value="lab_report">Lab Report</option>
                    <option value="diagnostic_report">Diagnostic Report</option>
                    <option value="surgery">Surgery / Procedure</option>
                    <option value="vaccination">Vaccination</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  required
                  placeholder="Clinical findings, observations, and treatment plan..."
                  value={recForm.description}
                  onChange={(e) => setRecForm({ ...recForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setRecFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-600"
                  />
                  <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
                    Save Clinical Record
                  </button>
                </div>
              </form>
            )}

            {/* Inline AI Explanation Result for Clinician Counseling */}
            {aiError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{aiError}</div>
            )}
            {aiResult && (
              <div className="bg-teal-50/60 border border-teal-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    AI Bilingual Patient Explanation (Educational — Not a Diagnosis) · {aiResult.sourceLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAiResult(null)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Dismiss
                  </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Plain English</p>
                    <p className="mt-1 text-slate-700 leading-relaxed">{aiResult.englishExplanation}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-teal-900">தமிழ் (Tamil)</p>
                    <p className="mt-1 text-slate-700 leading-relaxed">{aiResult.tamilExplanation}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h4 className="font-display text-base font-semibold text-slate-900 mb-4">
                Permitted Medical Records ({chart.records.length})
              </h4>
              <div className="divide-y divide-slate-100">
                {chart.records.map((r: any) => (
                  <div key={r.id} className="py-4 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{r.recordDate}</span> · <span className="capitalize">{r.category.replace(/_/g, ' ')}</span> ·{' '}
                        <span className={r.isClinicallyVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                          {r.isClinicallyVerified ? 'Clinically Verified' : 'Patient Reported (Unverified)'}
                        </span>
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{r.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{r.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={aiLoadingId === r.id}
                        onClick={() => handleAiExplain(r.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 rounded-lg whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {aiLoadingId === r.id ? 'Explaining...' : 'AI Summary (EN/தமிழ்)'}
                      </button>
                      {r.attachment && (
                        <button
                          type="button"
                          onClick={() => downloadAuthorizedRecordFile(r.id, r.attachment.originalName)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {r.attachment.originalName}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}

export function DoctorPrescriptionsPage() {
  const [patients, setPatients] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [patientId, setPatientId] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [meds, setMeds] = useState([{ medicineName: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    const [pRes, rxRes] = await Promise.all([api.get('/doctors/patients'), api.get('/prescriptions')]);
    const consentedForRx = (pRes.data.patients || []).filter((p: any) =>
      p.approvedCategories.includes('prescriptions')
    );
    setPatients(consentedForRx);
    if (consentedForRx.length > 0 && !patientId) setPatientId(consentedForRx[0].patientId);
    setPrescriptions(rxRes.data.prescriptions || []);
  }, [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateMed = (index: number, field: string, value: string) => {
    setMeds((prev) => prev.map((m, i) => (i === index ? { ...m, [field]: value } : m)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/prescriptions', { patientId, diagnosis, clinicalNotes, medications: meds });
      setSuccess('Digital prescription authored and delivered to patient.');
      setDiagnosis('');
      setClinicalNotes('');
      setMeds([{ medicineName: '', dosage: '', frequency: '', duration: '', instructions: '' }]);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Digital Prescriptions</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Issue structured, clinician-signed prescriptions to patients who have granted prescription consent.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900">Create Digital Prescription</h3>
        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
        {success && <div className="p-3 rounded-lg bg-emerald-50 text-sm text-emerald-800">{success}</div>}

        {patients.length === 0 ? (
          <p className="text-sm text-slate-500">No patients currently grant prescription access. Request consent first.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Authorized Patient</label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {patients.map((p) => (
                    <option key={p.patientId} value={p.patientId}>
                      {p.fullName} ({p.mediId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Diagnosis</label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="Primary clinical diagnosis"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Notes</label>
              <textarea
                rows={2}
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700">Medications</p>
                <button
                  type="button"
                  onClick={() =>
                    setMeds((prev) => [...prev, { medicineName: '', dosage: '', frequency: '', duration: '', instructions: '' }])
                  }
                  className="text-xs font-semibold text-sky-800 hover:underline"
                >
                  + Add Medication Row
                </button>
              </div>
              {meds.map((m, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-center">
                  <input
                    type="text"
                    required
                    placeholder="Medicine name"
                    value={m.medicineName}
                    onChange={(e) => updateMed(idx, 'medicineName', e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Dosage"
                    value={m.dosage}
                    onChange={(e) => updateMed(idx, 'dosage', e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Frequency"
                    value={m.frequency}
                    onChange={(e) => updateMed(idx, 'frequency', e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Duration"
                    value={m.duration}
                    onChange={(e) => updateMed(idx, 'duration', e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Instructions"
                      value={m.instructions}
                      onChange={(e) => updateMed(idx, 'instructions', e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    {meds.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMeds((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 text-slate-400 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
              Issue Digital Prescription
            </button>
          </>
        )}
      </form>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        <div className="px-6 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">Authored Prescriptions ({prescriptions.length})</h3>
        </div>
        {prescriptions.map((rx) => (
          <div key={rx.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">{rx.diagnosis}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Patient <span className="font-mono text-teal-700">{rx.patientMediId}</span> ·{' '}
                <span className="font-mono">{rx.prescriptionDate}</span> ·{' '}
                {rx.medications.map((m: any) => `${m.medicineName} ${m.dosage}`).join(', ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadPrescriptionPdf(rx)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);

  const load = useCallback(() => {
    api.get('/appointments').then((res) => setAppointments(res.data.appointments || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: string) => {
    await api.put(`/appointments/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Doctor Appointments</h2>
        <p className="text-sm text-slate-600 mt-0.5">Confirm, complete, or decline patient consultation bookings.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {appointments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No appointments scheduled.</div>
        ) : (
          appointments.map((apt) => (
            <div key={apt.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {apt.patientName} · <span className="font-mono text-xs text-teal-700">{apt.patientMediId}</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono">{apt.date}</span> at <span className="font-mono">{apt.timeSlot}</span> · {apt.reason}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold capitalize text-slate-700 mr-2">{apt.status}</span>
                {apt.status === 'scheduled' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(apt.id, 'confirmed')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(apt.id, 'rejected')}
                      className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                    >
                      Decline
                    </button>
                  </>
                )}
                {apt.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(apt.id, 'completed')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function DoctorProfilePage() {
  const [form, setForm] = useState<any>(null);
  const [slotsText, setSlotsText] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    api.get('/doctors/profile').then((res) => {
      const { user, profile } = res.data;
      setForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        qualification: profile?.qualification || '',
        specialization: profile?.specialization || '',
        hospitalAffiliation: profile?.hospitalAffiliation || '',
        department: profile?.department || '',
        consultationFee: profile?.consultationFee || 800,
        bio: profile?.bio || '',
      });
      setSlotsText((profile?.availableSlots || []).join(', '));
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const availableSlots = slotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await api.put('/doctors/profile', { ...form, availableSlots });
    setSaved('Doctor profile and availability slots updated.');
  };

  if (!form) return <div className="text-sm text-slate-500">Loading profile...</div>;

  return (
    <form onSubmit={handleSave} className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display text-lg font-bold text-slate-900">Doctor Profile & Slot Availability</h2>
      {saved && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{saved}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Qualification</label>
          <input
            type="text"
            value={form.qualification}
            onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Specialization</label>
          <input
            type="text"
            value={form.specialization}
            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Hospital Affiliation</label>
          <input
            type="text"
            value={form.hospitalAffiliation}
            onChange={(e) => setForm({ ...form, hospitalAffiliation: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
          <input
            type="text"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Available Daily Slots (comma-separated)</label>
        <input
          type="text"
          value={slotsText}
          onChange={(e) => setSlotsText(e.target.value)}
          className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Bio</label>
        <textarea
          rows={3}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
        Save Profile
      </button>
    </form>
  );
}

export function DoctorNotificationsAndAuditPage() {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    api.get('/doctors/audit-logs').then((res) => setLogs(res.data.logs || []));
  }, []);

  return (
    <div className="space-y-8">
      <SharedNotificationsPage />
      <div className="max-w-4xl bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-display text-base font-bold text-slate-900 mb-3">Your Clinical Audit Log</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2">
              <span className="font-mono text-sky-900">{l.action}</span>
              <span className="text-slate-600 flex-1 px-2">{l.details}</span>
              <span className="font-mono text-slate-500">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
