import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  Clock,
  CreditCard,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  Pill,
  QrCode,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';
import { api, extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const PATIENT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', labelKey: 'pnav.dashboard', to: '/patient/dashboard', icon: LayoutDashboard },
  { label: 'Medical ID', labelKey: 'pnav.mediId', to: '/patient/medi-id', icon: CreditCard },
  { label: 'My Profile', labelKey: 'pnav.profile', to: '/patient/profile', icon: User },
  { label: 'Medical Timeline', labelKey: 'pnav.history', to: '/patient/history', icon: Activity },
  { label: 'AI Report Assistant', labelKey: 'pnav.aiAssistant', to: '/patient/ai-assistant', icon: Sparkles },
  { label: 'Prescriptions', labelKey: 'pnav.prescriptions', to: '/patient/prescriptions', icon: FileText },
  { label: 'Reports Vault', labelKey: 'pnav.reports', to: '/patient/reports', icon: FolderOpen },
  { label: 'Allergies', labelKey: 'pnav.allergies', to: '/patient/allergies', icon: AlertTriangle },
  { label: 'Medications', labelKey: 'pnav.medications', to: '/patient/medications', icon: Pill },
  { label: 'Appointments', labelKey: 'pnav.appointments', to: '/patient/appointments', icon: Calendar },
  { label: 'Emergency QR', labelKey: 'pnav.emergencyQr', to: '/patient/emergency-qr', icon: QrCode },
  { label: 'Consent Management', labelKey: 'pnav.consents', to: '/patient/consents', icon: ShieldCheck },
  { label: 'Access History', labelKey: 'pnav.accessHistory', to: '/patient/access-history', icon: History },
  { label: 'Notifications', labelKey: 'pnav.notifications', to: '/patient/notifications', icon: Bell },
  { label: 'Settings', labelKey: 'pnav.settings', to: '/patient/settings', icon: Settings },
];

export function PatientShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <PortalLayout
      portalTitle={t('portal.patient')}
      roleLabel={t('role.patient')}
      navItems={PATIENT_NAV_ITEMS}
      notificationPath="/patient/notifications"
    >
      {children}
    </PortalLayout>
  );
}

export function PatientMedicationsPage() {
  const [meds, setMeds] = useState<any[]>([]);
  const [form, setForm] = useState({ medicineName: '', dosage: '', frequency: '', instructions: '' });

  const load = useCallback(() => {
    api.get('/patients/medications').then((res) => setMeds(res.data.medications || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/patients/medications', form);
    setForm({ medicineName: '', dosage: '', frequency: '', instructions: '' });
    load();
  };

  const toggleActive = async (med: any) => {
    await api.put(`/patients/medications/${med.id}`, { active: !med.active });
    load();
  };

  const removeMed = async (id: string) => {
    await api.delete(`/patients/medications/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Medications</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Track active prescriptions and self-reported medications. Never alter prescribed doses without clinician advice.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <p className="text-sm font-semibold text-slate-900">Add Self-Tracked Medication</p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Medicine name"
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            required
            placeholder="Dosage (e.g. 500mg)"
            value={form.dosage}
            onChange={(e) => setForm({ ...form, dosage: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            required
            placeholder="Frequency (e.g. Twice daily)"
            value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            Add Medication
          </button>
        </div>
        <input
          type="text"
          placeholder="Optional instructions"
          value={form.instructions}
          onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
        />
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Medication</th>
              <th className="px-5 py-3 font-medium">Dosage & Frequency</th>
              <th className="px-5 py-3 font-medium">Source / Prescriber</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {meds.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-slate-900">{m.medicineName}</p>
                  {m.instructions && <p className="text-xs text-slate-500 mt-0.5">{m.instructions}</p>}
                </td>
                <td className="px-5 py-3.5 text-slate-700">
                  <span className="font-mono text-xs">{m.dosage}</span> · {m.frequency}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  {m.prescribingDoctor ? `Prescribed by ${m.prescribingDoctor}` : 'Patient Reported'}
                </td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs font-semibold ${m.active ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {m.active ? 'Active' : 'Completed'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleActive(m)}
                    className="text-xs font-medium text-sky-800 hover:underline"
                  >
                    {m.active ? 'Mark Completed' : 'Reactivate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeMed(m.id)}
                    className="text-xs font-medium text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PatientAppointmentsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [specFilter, setSpecFilter] = useState('all');
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    const [dRes, aRes] = await Promise.all([api.get('/patients/doctors'), api.get('/appointments')]);
    setDoctors(dRes.data.doctors || []);
    setAppointments(aRes.data.appointments || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    setError('');
    setSuccess('');
    try {
      await api.post('/appointments', {
        doctorId: selectedDoctor.doctorId,
        date,
        timeSlot,
        reason,
      });
      setSuccess(`Appointment booked with ${selectedDoctor.fullName} on ${date} at ${timeSlot}.`);
      setSelectedDoctor(null);
      setReason('');
      setTimeSlot('');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCancel = async (id: string) => {
    await api.put(`/appointments/${id}`, { status: 'cancelled' });
    await load();
  };

  const specializations = ['all', ...Array.from(new Set(doctors.map((d) => d.specialization)))];
  const filteredDoctors = doctors.filter((d) => specFilter === 'all' || d.specialization === specFilter);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Appointments & Verified Doctors</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Book verified specialists with real-time slot conflict protection.
        </p>
      </div>

      {success && <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{success}</div>}
      {error && <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

      {/* Verified Doctors Directory */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-slate-900">Find a Verified Doctor</h3>
          <div className="flex flex-wrap gap-1.5">
            {specializations.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSpecFilter(spec)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                  specFilter === spec ? 'bg-sky-800 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {spec === 'all' ? 'All Specializations' : spec}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDoctors.map((doc) => (
            <div key={doc.doctorId} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-teal-700">{doc.specialization} · Verified Clinician</p>
                <h4 className="mt-1 font-display text-base font-bold text-slate-900">{doc.fullName}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{doc.qualification} · {doc.hospitalAffiliation}</p>
                {doc.bio && <p className="mt-2 text-sm text-slate-600">{doc.bio}</p>}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {doc.availableSlots?.length || 0} daily slots available
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDoctor(doc);
                    setTimeSlot(doc.availableSlots?.[0] || '10:00 AM');
                    setError('');
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
                >
                  Book Slot
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Booking Form */}
      {selectedDoctor && (
        <form onSubmit={handleBook} className="bg-white border border-sky-300 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              Schedule with {selectedDoctor.fullName} ({selectedDoctor.specialization})
            </h3>
            <button type="button" onClick={() => setSelectedDoctor(null)} className="text-xs text-slate-500 hover:text-slate-900">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Appointment Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Time Slot</label>
              <select
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {(selectedDoctor.availableSlots || ['10:00 AM']).map((slot: string) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Consultation</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Follow-up blood pressure evaluation"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
            Confirm Booking
          </button>
        </form>
      )}

      {/* Existing Appointments */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">Your Appointment History</h3>
        </div>
        {appointments.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No appointments booked yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {appointments.map((apt) => (
              <div key={apt.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {apt.doctorName} · <span className="font-normal text-slate-600">{apt.specialization}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">{apt.date}</span> at <span className="font-mono">{apt.timeSlot}</span> · {apt.hospitalName}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">Reason: {apt.reason}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold capitalize ${
                      apt.status === 'confirmed' || apt.status === 'completed'
                        ? 'text-emerald-700'
                        : apt.status === 'cancelled' || apt.status === 'rejected'
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {apt.status}
                  </span>
                  {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => handleCancel(apt.id)}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PatientEmergencyQrPage() {
  const { t } = useLanguage();
  const [tokens, setTokens] = useState<any[]>([]);
  const [expiresInHours, setExpiresInHours] = useState(720);
  const [sharedFields, setSharedFields] = useState({
    showName: true,
    showMediId: true,
    showBloodGroup: true,
    showEmergencyContact: true,
    showAllergies: true,
    showCriticalInfo: true,
    showInstructions: true,
  });
  const [generating, setGenerating] = useState(false);

  const load = useCallback(() => {
    api.get('/emergency/tokens').then((res) => setTokens(res.data.tokens || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeToken = tokens.find((t) => t.status === 'active');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await api.post('/emergency/generate', { expiresInHours, sharedFields });
      load();
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async (tokenId: string) => {
    await api.post('/emergency/revoke', { tokenId });
    load();
  };

  const fieldOptions: Array<{ key: keyof typeof sharedFields; label: string }> = [
    { key: 'showName', label: 'Patient Full Name' },
    { key: 'showMediId', label: 'Unique Medi-ID' },
    { key: 'showBloodGroup', label: 'Blood Group' },
    { key: 'showEmergencyContact', label: 'Emergency Contact Name & Phone' },
    { key: 'showAllergies', label: 'Known Allergies & Reactions' },
    { key: 'showCriticalInfo', label: 'Critical Medical Conditions' },
    { key: 'showInstructions', label: 'Emergency Responder Instructions' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">{t('qr.title')}</h2>
        <p className="text-sm text-slate-600 mt-0.5">{t('qr.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active QR Display */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center text-center">
          {activeToken ? (
            <>
              <p className="text-xs font-semibold text-emerald-700">Active Revocable Emergency QR</p>
              <img
                src={activeToken.qrDataUrl}
                alt="Active Emergency QR"
                className="mt-4 w-56 h-56 rounded-xl border border-slate-200 p-2 bg-white"
              />
              <p className="mt-3 font-mono text-xs text-slate-600 break-all">{activeToken.token}</p>
              <p className="mt-2 text-xs text-slate-500">
                Expires: <span className="font-mono">{new Date(activeToken.expiresAt).toLocaleString()}</span> · Scans:{' '}
                <strong className="tabular-nums">{activeToken.accessCount}</strong>
              </p>

              <div className="mt-5 w-full flex flex-col gap-2">
                <Link
                  to={activeToken.emergencyUrl}
                  className="w-full py-2 text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 rounded-lg"
                >
                  Open Live Responder Preview
                </Link>
                <button
                  type="button"
                  onClick={() => handleRevoke(activeToken.id)}
                  className="w-full py-2 text-sm font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
                >
                  Revoke Active QR Immediately
                </button>
              </div>
            </>
          ) : (
            <div className="py-12">
              <QrCode className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="mt-3 text-sm font-semibold text-slate-900">No Active Emergency QR</p>
              <p className="mt-1 text-xs text-slate-500">
                Select which emergency fields to share on the right and generate a revocable token.
              </p>
            </div>
          )}
        </div>

        {/* Configure & Generate Form */}
        <form onSubmit={handleGenerate} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {activeToken ? 'Rotate & Reconfigure Emergency QR' : 'Generate New Emergency QR'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generating a new token automatically revokes any previous token.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Fields Permitted During Emergency Scan</p>
            {fieldOptions.map((opt) => (
              <label key={opt.key} className="flex items-center gap-3 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sharedFields[opt.key]}
                  onChange={(e) => setSharedFields((prev) => ({ ...prev, [opt.key]: e.target.checked }))}
                  className="rounded border-slate-300 text-sky-800 focus:ring-sky-700"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Token Expiration Window</label>
            <select
              value={expiresInHours}
              onChange={(e) => setExpiresInHours(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value={24}>24 Hours (Short Travel)</option>
              <option value={168}>7 Days</option>
              <option value={720}>30 Days (Recommended)</option>
              <option value={2160}>90 Days</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
          >
            {generating ? 'Generating Token...' : activeToken ? 'Rotate & Generate New QR' : 'Generate Emergency QR'}
          </button>
        </form>
      </div>

      {/* Previous Tokens */}
      {tokens.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">Emergency Token History</h3>
          <div className="divide-y divide-slate-100 text-sm">
            {tokens.map((t) => (
              <div key={t.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-slate-800">{t.token.slice(0, 26)}...</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Created {new Date(t.createdAt).toLocaleString()} · Expires {new Date(t.expiresAt).toLocaleString()} · Scans: {t.accessCount}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold capitalize ${
                    t.status === 'active' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const ALL_CONSENT_CATEGORIES = [
  { id: 'medical_history', label: 'Medical History' },
  { id: 'prescriptions', label: 'Prescriptions' },
  { id: 'reports', label: 'Lab & Diagnostic Reports' },
  { id: 'allergies', label: 'Allergies' },
  { id: 'medications', label: 'Medications' },
];

export function PatientConsentsPage() {
  const { t } = useLanguage();
  const [consents, setConsents] = useState<any[]>([]);
  const [selectedCats, setSelectedCats] = useState<Record<string, string[]>>({});
  const [selectedDurations, setSelectedDurations] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    const { data } = await api.get('/consents');
    const list = data.consents || [];
    setConsents(list);
    const catsInit: Record<string, string[]> = {};
    const durInit: Record<string, number> = {};
    for (const c of list) {
      if (c.status === 'pending') {
        catsInit[c.id] = [...c.requestedCategories];
        durInit[c.id] = c.durationHours || 72;
      }
    }
    setSelectedCats(catsInit);
    setSelectedDurations(durInit);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleCategory = (consentId: string, catId: string) => {
    setSelectedCats((prev) => {
      const current = prev[consentId] || [];
      return {
        ...prev,
        [consentId]: current.includes(catId) ? current.filter((c) => c !== catId) : [...current, catId],
      };
    });
  };

  const handleApprove = async (id: string) => {
    const cats = selectedCats[id] || [];
    if (cats.length === 0) return;
    await api.put(`/consents/${id}/approve`, {
      approvedCategories: cats,
      durationHours: selectedDurations[id] || 72,
    });
    await load();
  };

  const handleReject = async (id: string) => {
    await api.put(`/consents/${id}/reject`);
    await load();
  };

  const handleRevoke = async (id: string) => {
    await api.put(`/consents/${id}/revoke`);
    await load();
  };

  const pending = consents.filter((c) => c.status === 'pending');
  const active = consents.filter((c) => c.status === 'approved');
  const past = consents.filter((c) => c.status !== 'pending' && c.status !== 'approved');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">{t('consent.title')}</h2>
        <p className="text-sm text-slate-600 mt-0.5">{t('consent.subtitle')}</p>
      </div>

      {/* Pending Requests */}
      <div className="space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900">
          Pending Requests ({pending.length})
        </h3>
        {pending.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            No pending access requests.
          </div>
        ) : (
          pending.map((c) => (
            <div key={c.id} className="bg-white border border-amber-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-amber-800 capitalize">{c.requesterRole} Access Request</p>
                  <h4 className="mt-0.5 font-display text-lg font-bold text-slate-900">{c.requesterName}</h4>
                  <p className="text-xs text-slate-600">{c.requesterDetail}</p>
                  <p className="mt-2 text-sm text-slate-700">Purpose: {c.purpose}</p>
                </div>
                <div className="text-right">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Access Duration</label>
                  <select
                    value={selectedDurations[c.id] || 72}
                    onChange={(e) => setSelectedDurations((prev) => ({ ...prev, [c.id]: Number(e.target.value) }))}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={24}>24 Hours</option>
                    <option value={72}>3 Days (72h)</option>
                    <option value={168}>7 Days</option>
                    <option value={720}>30 Days</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Choose Categories to Permit:</p>
                <div className="flex flex-wrap gap-4">
                  {ALL_CONSENT_CATEGORIES.map((cat) => (
                    <label key={cat.id} className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(selectedCats[c.id] || []).includes(cat.id)}
                        onChange={() => toggleCategory(c.id, cat.id)}
                        className="rounded border-slate-300 text-sky-800"
                      />
                      <span>{cat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleApprove(c.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                >
                  <Check className="w-4 h-4" />
                  Approve Selected Categories
                </button>
                <button
                  type="button"
                  onClick={() => handleReject(c.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-4 h-4" />
                  Reject Request
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Active Consents */}
      <div className="space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900">
          Active Granted Permissions ({active.length})
        </h3>
        {active.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
            No clinicians or hospitals currently hold access to your records.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {active.map((c) => (
              <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">{c.requesterName}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{c.requesterDetail}</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Permitted: <span className="font-medium text-slate-800">{c.approvedCategories.join(', ').replace(/_/g, ' ')}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Expires {c.expiresAt ? new Date(c.expiresAt).toLocaleString() : '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevoke(c.id)}
                  className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg"
                >
                  Revoke Access Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Consent History */}
      {past.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">Consent History</h3>
          <div className="divide-y divide-slate-100 text-sm">
            {past.map((c) => (
              <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{c.requesterName}</p>
                  <p className="text-xs text-slate-500">{c.purpose}</p>
                </div>
                <span className="text-xs font-semibold text-slate-600 capitalize">{c.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PatientAccessHistoryPage() {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    api.get('/patients/access-history').then((res) => setLogs(res.data.logs || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Access History & Audit Trail</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Every lookup, record view, document download, consent update, and emergency QR scan associated with your Medi-ID.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Timestamp</th>
                <th className="px-5 py-3 font-medium">Actor</th>
                <th className="px-5 py-3 font-medium">Event</th>
                <th className="px-5 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-slate-900 font-medium whitespace-nowrap">
                    {l.actorName} <span className="text-xs text-slate-500 font-normal">({l.actorRole})</span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-sky-900 whitespace-nowrap">{l.action}</td>
                  <td className="px-5 py-3 text-slate-600 text-xs">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SharedNotificationsPage() {
  const { refreshSession } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);

  const load = useCallback(async () => {
    const { data } = await api.get('/notifications');
    setNotifications(data.notifications || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await api.put(`/notifications/${id}/read`);
    await load();
    await refreshSession();
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    await load();
    await refreshSession();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Notifications</h2>
          <p className="text-sm text-slate-600 mt-0.5">Security alerts, consent requests, prescriptions, and appointments.</p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="px-3.5 py-2 text-xs font-semibold text-sky-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
        >
          Mark All as Read
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className={`p-5 flex flex-wrap items-start justify-between gap-4 ${n.read ? '' : 'bg-sky-50/40'}`}>
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="capitalize font-medium text-sky-900">{n.type.replace('_', ' ')}</span>
                  <span>·</span>
                  <span className="font-mono">{new Date(n.createdAt).toLocaleString()}</span>
                  {!n.read && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-teal-700">Unread</span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{n.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {n.link && (
                  <Link to={n.link} className="text-xs font-semibold text-sky-800 hover:underline">
                    Open
                  </Link>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Mark read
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

export function PatientSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const { data } = await api.put('/auth/change-password', { currentPassword, newPassword });
      setMessage(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Account & Security Settings</h2>
        <p className="text-sm text-slate-600 mt-0.5">Update your password and review privacy protections.</p>
      </div>

      <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900">Change Password</h3>
        {message && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{message}</div>}
        {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">New Password (min 8 characters)</label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
          Update Password
        </button>
      </form>
    </div>
  );
}
