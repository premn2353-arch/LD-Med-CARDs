import { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  Download,
  FolderTree,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Users,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';
import { api, downloadAuthorizedRecordFile, extractErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

export const HOSPITAL_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', labelKey: 'hnav.dashboard', to: '/hospital/dashboard', icon: LayoutDashboard },
  { label: 'Hospital Profile', labelKey: 'hnav.profile', to: '/hospital/profile', icon: Building2 },
  { label: 'Doctors', labelKey: 'hnav.doctors', to: '/hospital/doctors', icon: Stethoscope },
  { label: 'Departments', labelKey: 'hnav.departments', to: '/hospital/departments', icon: FolderTree },
  { label: 'Staff & Permissions', labelKey: 'hnav.staff', to: '/hospital/staff', icon: Users },
  { label: 'Appointments', labelKey: 'hnav.appointments', to: '/hospital/appointments', icon: Calendar },
  { label: 'Access & Patients', labelKey: 'hnav.accessRequests', to: '/hospital/access-requests', icon: ShieldCheck },
  { label: 'Reports', labelKey: 'hnav.reports', to: '/hospital/reports', icon: BarChart3 },
];

export function HospitalShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <PortalLayout portalTitle={t('portal.hospital')} roleLabel={t('role.hospital')} navItems={HOSPITAL_NAV_ITEMS}>
      {children}
    </PortalLayout>
  );
}

export function HospitalDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/hospitals/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <div className="text-sm text-slate-500">Loading hospital dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <p className="text-xs font-medium text-teal-700 capitalize">
          {data.profile?.city} · Verification: {data.profile?.verificationStatus} · Reg. {data.profile?.registrationNumber}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{data.profile?.hospitalName}</h2>
        <p className="text-sm text-slate-600 mt-1">{data.profile?.address}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {[
          { label: 'Affiliated Doctors', value: data.summary.totalDoctors },
          { label: 'Active Departments', value: data.summary.totalDepartments },
          { label: 'Credentialed Staff', value: data.summary.totalStaff ?? 0 },
          { label: 'Total Appointments', value: data.summary.totalAppointments },
          { label: 'Active Consents', value: data.summary.activeConsents },
        ].map((k) => (
          <div key={k.label} className="p-5">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Departments</h3>
          <div className="divide-y divide-slate-100">
            {data.departments.map((d: any) => (
              <div key={d.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-slate-900">{d.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {d.headDoctorName || 'Department Head'} · {d.floorOrWing || 'Main Block'}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Recent Appointments</h3>
          <div className="divide-y divide-slate-100">
            {data.recentAppointments.map((a: any) => (
              <div key={a.id} className="py-3 first:pt-0 last:pb-0 flex justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{a.patientName}</p>
                  <p className="text-xs text-slate-500">{a.doctorName} · {a.specialization}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-mono text-slate-800">{a.date}</p>
                  <p className="text-slate-500 capitalize">{a.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HospitalProfilePage() {
  const [form, setForm] = useState<any>(null);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    api.get('/hospitals/profile').then((res) => setForm(res.data.profile));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put('/hospitals/profile', form);
    setSaved('Hospital profile updated.');
  };

  if (!form) return <div className="text-sm text-slate-500">Loading hospital profile...</div>;

  return (
    <form onSubmit={handleSave} className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display text-lg font-bold text-slate-900">Hospital Institutional Profile</h2>
      {saved && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{saved}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Hospital Name</label>
          <input
            type="text"
            value={form.hospitalName || ''}
            onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
          <input
            type="text"
            value={form.city || ''}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
          <input
            type="text"
            value={form.address || ''}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Main Phone</label>
          <input
            type="text"
            value={form.phone || ''}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Helpline</label>
          <input
            type="text"
            value={form.emergencyPhone || ''}
            onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Website</label>
          <input
            type="text"
            value={form.website || ''}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Bed Capacity</label>
          <input
            type="number"
            value={form.bedCapacity || ''}
            onChange={(e) => setForm({ ...form, bedCapacity: Number(e.target.value) })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>
      <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
        Save Profile
      </button>
    </form>
  );
}

export function HospitalDoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    qualification: '',
    specialization: '',
    registrationNumber: '',
    department: '',
  });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/hospitals/doctors').then((res) => setDoctors(res.data.doctors || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/hospitals/doctors', form);
      setForm({ fullName: '', email: '', phone: '', password: '', qualification: '', specialization: '', registrationNumber: '', department: '' });
      setShowAdd(false);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Affiliated Doctors</h2>
          <p className="text-sm text-slate-600 mt-0.5">Onboard and manage clinicians affiliated with your facility.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
        >
          {showAdd ? 'Close Form' : 'Onboard Doctor'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required placeholder="Doctor Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required type="email" placeholder="Work Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required type="password" minLength={8} placeholder="Temporary Password (min 8)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Qualification (e.g., MBBS, MD)" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
            <input required placeholder="Medical Reg. Number" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} className="px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
            <input placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
            Create Doctor Account
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Clinician</th>
              <th className="px-5 py-3 font-medium">Specialization</th>
              <th className="px-5 py-3 font-medium">Registration No.</th>
              <th className="px-5 py-3 font-medium">Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {doctors.map((d) => (
              <tr key={d.id}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-slate-900">{d.fullName}</p>
                  <p className="text-xs text-slate-500">{d.qualification} · {d.email}</p>
                </td>
                <td className="px-5 py-3.5 text-slate-700">{d.specialization}</td>
                <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{d.registrationNumber}</td>
                <td className="px-5 py-3.5">
                  <span className={`text-xs font-semibold capitalize ${d.verificationStatus === 'verified' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {d.verificationStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HospitalDepartmentsPage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', headDoctorName: '', floorOrWing: '', description: '' });

  const load = useCallback(() => {
    api.get('/hospitals/departments').then((res) => setDepartments(res.data.departments || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/hospitals/departments', form);
    setForm({ name: '', headDoctorName: '', floorOrWing: '', description: '' });
    load();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/hospitals/departments/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Hospital Departments</h2>
        <p className="text-sm text-slate-600 mt-0.5">Configure clinical units and assigned department leads.</p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Department Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          <input placeholder="Head of Department" value={form.headDoctorName} onChange={(e) => setForm({ ...form, headDoctorName: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          <input placeholder="Wing / Floor" value={form.floorOrWing} onChange={(e) => setForm({ ...form, floorOrWing: e.target.value })} className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input placeholder="Clinical scope description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
          <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
            Add Department
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {departments.map((d) => (
          <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">{d.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {d.headDoctorName || 'Unassigned'} · {d.floorOrWing || 'Main Building'}
              </p>
              {d.description && <p className="mt-2 text-sm text-slate-600">{d.description}</p>}
            </div>
            <button type="button" onClick={() => handleDelete(d.id)} className="p-2 text-slate-400 hover:text-red-700">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HospitalAppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);

  const load = useCallback(() => {
    api.get('/hospitals/appointments').then((res) => setAppointments(res.data.appointments || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: string) => {
    await api.put(`/appointments/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold text-slate-900">Hospital Appointments</h2>
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {appointments.map((a) => (
          <div key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">
                {a.patientName} <span className="font-mono text-xs text-teal-700">({a.patientMediId})</span>
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {a.doctorName} ({a.specialization}) · <span className="font-mono">{a.date}</span> {a.timeSlot}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold capitalize text-slate-700 mr-2">{a.status}</span>
              {a.status === 'scheduled' && (
                <button
                  type="button"
                  onClick={() => setStatus(a.id, 'confirmed')}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 rounded-lg"
                >
                  Confirm
                </button>
              )}
              {a.status !== 'cancelled' && a.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => setStatus(a.id, 'cancelled')}
                  className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-lg"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HospitalAccessRequestsPage() {
  const [consents, setConsents] = useState<any[]>([]);
  const [mediId, setMediId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState('');
  const [authorizedChart, setAuthorizedChart] = useState<any>(null);
  const [loadingChart, setLoadingChart] = useState(false);

  const load = useCallback(() => {
    api.get('/hospitals/access-requests').then((res) => setConsents(res.data.consents || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/hospitals/access-requests', {
        mediId,
        categories: ['medical_history', 'reports', 'allergies', 'prescriptions', 'medications'],
        purpose,
        durationHours: 72,
      });
      setMediId('');
      setPurpose('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const viewAuthorizedPatient = async (patientId: string) => {
    setError('');
    setLoadingChart(true);
    try {
      const { data } = await api.get(`/hospitals/patients/${patientId}`);
      setAuthorizedChart(data);
    } catch (err) {
      setAuthorizedChart(null);
      setError(extractErrorMessage(err));
    } finally {
      setLoadingChart(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Institutional Access Requests & Authorized Patients</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Hospital staff never receive access to patient records without explicit patient consent approval.
        </p>
      </div>

      <form onSubmit={handleRequest} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Patient Medi-ID (e.g. MP-2026-000101)"
            value={mediId}
            onChange={(e) => setMediId(e.target.value)}
            className="px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
          />
          <input
            required
            placeholder="Clinical / Admission Purpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
            Request Patient Consent
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {consents.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No institutional access requests submitted yet.</div>
        ) : (
          consents.map((c) => (
            <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {c.patientName} <span className="font-mono text-xs text-teal-700">({c.patientMediId})</span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5">{c.purpose}</p>
                {c.approvedCategories?.length > 0 && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Permitted: {c.approvedCategories.join(', ').replace(/_/g, ' ')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-semibold capitalize ${
                    c.status === 'approved' ? 'text-emerald-700' : c.status === 'pending' ? 'text-amber-700' : 'text-red-700'
                  }`}
                >
                  {c.status}
                </span>
                {c.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => viewAuthorizedPatient(c.patientId)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
                  >
                    View Authorized Info
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {loadingChart && <div className="text-sm text-slate-500">Verifying hospital consent and loading authorized patient chart...</div>}

      {authorizedChart && (
        <div className="bg-white border border-teal-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <p className="font-mono text-xs font-semibold text-teal-700">
                Authorized Hospital View · {authorizedChart.patient.mediId}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{authorizedChart.patient.fullName}</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Blood Group: <strong className="text-red-700">{authorizedChart.patient.bloodGroup || 'Unknown'}</strong> ·
                Emergency Contact: {authorizedChart.patient.emergencyContactName} ({authorizedChart.patient.emergencyContactPhone})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAuthorizedChart(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Close Chart
            </button>
          </div>

          {authorizedChart.allergies?.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-xs font-bold text-red-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Documented Allergies
              </p>
              <p className="text-xs text-red-800 mt-1">
                {authorizedChart.allergies.map((a: any) => `${a.allergenName} (${a.severity.replace('_', ' ')} — ${a.reaction})`).join(' · ')}
              </p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              Authorized Medical Records ({authorizedChart.records.length})
            </p>
            {authorizedChart.records.length === 0 ? (
              <p className="text-xs text-slate-500">No permitted records in approved categories.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {authorizedChart.records.map((r: any) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-slate-500">{r.recordDate} · {r.category.replace(/_/g, ' ')}</p>
                      <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{r.description}</p>
                    </div>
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
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const STAFF_PERMISSION_OPTIONS = [
  { id: 'view_authorized_records', label: 'View Consented Patient Records' },
  { id: 'request_consent', label: 'Request Patient Consent' },
  { id: 'manage_appointments', label: 'Manage Appointments' },
  { id: 'manage_departments', label: 'Manage Departments' },
  { id: 'view_reports', label: 'View Hospital Analytics' },
];

export function HospitalStaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    roleTitle: '',
    department: '',
    permissions: ['view_authorized_records', 'request_consent'],
  });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/hospitals/staff').then((res) => setStaff(res.data.staff || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const togglePerm = (permId: string) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permId)
        ? prev.permissions.filter((p) => p !== permId)
        : [...prev.permissions, permId],
    }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/hospitals/staff', form);
      setForm({
        fullName: '',
        email: '',
        roleTitle: '',
        department: '',
        permissions: ['view_authorized_records', 'request_consent'],
      });
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggleStatus = async (member: any) => {
    const next = member.status === 'active' ? 'inactive' : 'active';
    await api.put(`/hospitals/staff/${member.id}`, { status: next });
    load();
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/hospitals/staff/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Hospital Staff & Granular Permissions</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Assign least-privilege operational permissions to triage nurses, coordinators, and health information officers.
        </p>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <p className="text-sm font-semibold text-slate-900">Add Staff Member</p>
        {error && <div className="p-3 rounded-lg bg-red-50 text-sm text-red-700">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            required
            type="email"
            placeholder="Work Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            required
            placeholder="Role Title (e.g., Triage Nurse)"
            value={form.roleTitle}
            onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            required
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          {STAFF_PERMISSION_OPTIONS.map((opt) => (
            <label key={opt.id} className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.permissions.includes(opt.id)}
                onChange={() => togglePerm(opt.id)}
                className="rounded border-slate-300 text-sky-800"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
        <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
          Assign Staff Member
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Staff Member</th>
                <th className="px-5 py-3 font-medium">Role & Department</th>
                <th className="px-5 py-3 font-medium">Granted Permissions</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{m.fullName}</p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">
                    <p className="font-medium text-slate-900">{m.roleTitle}</p>
                    <p className="text-slate-500">{m.department}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {(m.permissions || []).map((p: string) => p.replace(/_/g, ' ')).join(' · ')}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-semibold capitalize ${m.status === 'active' ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {m.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleStatus(m)}
                      className="text-xs font-semibold text-sky-800 hover:underline"
                    >
                      {m.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="text-xs font-semibold text-red-700 hover:underline"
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
    </div>
  );
}

export function HospitalReportsPage() {
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => {
    api.get('/hospitals/reports').then((res) => setMetrics(res.data.metrics));
  }, []);

  if (!metrics) return <div className="text-sm text-slate-500">Loading activity reports...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Hospital Activity Reports</h2>
        <p className="text-sm text-slate-600 mt-0.5">Live metrics computed directly from database records.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Appointments by Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.appointmentsByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Appointments by Specialization</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.appointmentsBySpecialization}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="specialization" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
