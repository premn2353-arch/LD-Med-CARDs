import { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { PortalLayout, type NavItem } from '../../components/PortalLayout';
import { api, extractErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

export const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', labelKey: 'anav.dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Patients', labelKey: 'anav.patients', to: '/admin/patients', icon: Users },
  { label: 'Doctors', labelKey: 'anav.doctors', to: '/admin/doctors', icon: Stethoscope },
  { label: 'Hospitals', labelKey: 'anav.hospitals', to: '/admin/hospitals', icon: Building2 },
  { label: 'Verification', labelKey: 'anav.verification', to: '/admin/verification', icon: ShieldCheck },
  { label: 'Appointments', labelKey: 'anav.appointments', to: '/admin/appointments', icon: Calendar },
  { label: 'Audit Logs', labelKey: 'anav.auditLogs', to: '/admin/audit-logs', icon: ClipboardList },
  { label: 'System Settings', labelKey: 'anav.settings', to: '/admin/settings', icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <PortalLayout portalTitle={t('portal.admin')} roleLabel={t('role.admin')} navItems={ADMIN_NAV_ITEMS}>
      {children}
    </PortalLayout>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <div className="text-sm text-slate-500">Loading live platform telemetry...</div>;

  const m = data.metrics;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Platform Overview</h2>
        <p className="text-sm text-slate-600 mt-0.5">All figures and charts below are computed directly from live database collections.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {[
          { label: 'Registered Patients', value: m.totalPatients },
          { label: 'Doctors (Verified / Total)', value: `${m.verifiedDoctors} / ${m.totalDoctors}` },
          { label: 'Hospitals (Verified / Total)', value: `${m.verifiedHospitals} / ${m.totalHospitals}` },
          { label: 'Pending Verifications', value: m.pendingVerifications },
        ].map((k) => (
          <div key={k.label} className="p-5">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {[
          { label: 'Medical Records', value: m.totalRecords },
          { label: 'Digital Prescriptions', value: m.totalPrescriptions },
          { label: 'Total Appointments', value: m.totalAppointments },
          { label: 'Active Consents / Emergency QRs', value: `${m.activeConsents} / ${m.activeEmergencyQRs}` },
        ].map((k) => (
          <div key={k.label} className="p-5">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Accounts by Role</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.usersByRole}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="role" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Medical Records by Category</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.recordsByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Consent Governance Status</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.consentsByStatus || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1E293B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-slate-900 mb-4">Recent Platform Activity</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {data.recentActivity.map((l: any) => (
            <div key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2">
              <span className="font-mono text-sky-900 font-medium">{l.action}</span>
              <span className="text-slate-700 flex-1 px-2">
                <strong>{l.actorName}</strong> — {l.details}
              </span>
              <span className="font-mono text-slate-500 tabular-nums">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminUsersByRolePage({ role, title }: { role: 'patient' | 'doctor' | 'hospital'; title: string }) {
  const [users, setUsers] = useState<any[]>([]);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(() => {
    api.get(`/admin/users?role=${role}`).then((res) => setUsers(res.data.users || []));
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (u: any) => {
    setFeedback('');
    const next = u.status === 'suspended' ? 'active' : 'suspended';
    await api.put(`/admin/users/${u.id}/status`, { status: next });
    setFeedback(`Account ${u.email} is now ${next}.`);
    load();
  };

  const changeRole = async (u: any, nextRole: string) => {
    if (nextRole === u.role) return;
    setFeedback('');
    try {
      await api.put(`/admin/users/${u.id}/role`, { role: nextRole });
      setFeedback(`Updated role for ${u.email} to ${nextRole}.`);
      load();
    } catch (err) {
      setFeedback(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-600 mt-0.5">Manage registered {role} accounts, roles, and access status.</p>
      </div>

      {feedback && <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-sm text-sky-900">{feedback}</div>}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name & Email</th>
                <th className="px-5 py-3 font-medium">Identifier</th>
                <th className="px-5 py-3 font-medium">Verification</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Account Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-teal-700">
                    {u.profile?.mediId || u.profile?.registrationNumber || '—'}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold capitalize text-slate-700">
                    {u.verificationStatus}
                  </td>
                  <td className="px-5 py-3.5">
                    <select
                      aria-label={`Change role for ${u.fullName}`}
                      value={u.role}
                      onChange={(e) => changeRole(u, e.target.value)}
                      className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white capitalize"
                    >
                      <option value="patient">patient</option>
                      <option value="doctor">doctor</option>
                      <option value="hospital">hospital</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-xs font-semibold capitalize ${u.status === 'active' ? 'text-emerald-700' : 'text-red-700'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStatus(u)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                        u.status === 'suspended'
                          ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                          : 'text-red-700 border-red-200 hover:bg-red-50'
                      }`}
                    >
                      {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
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

export function AdminVerificationPage() {
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(() => {
    api.get('/admin/verifications').then((res) => setItems(res.data.verifications || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id: string, status: 'verified' | 'rejected') => {
    await api.put(`/admin/verification/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Credential Verification Queue</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Verify doctor medical registration numbers and hospital institutional registrations.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {items.map((item) => (
          <div key={item.profileId} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-sky-800 capitalize">
                {item.entityType} · Reg. <span className="font-mono">{item.registrationNumber}</span>
              </p>
              <p className="mt-0.5 text-base font-bold text-slate-900">{item.name}</p>
              <p className="text-xs text-slate-600 mt-0.5">{item.detail} · {item.email}</p>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`text-xs font-semibold capitalize mr-2 ${
                  item.verificationStatus === 'verified'
                    ? 'text-emerald-700'
                    : item.verificationStatus === 'rejected'
                      ? 'text-red-700'
                      : 'text-amber-700'
                }`}
              >
                {item.verificationStatus}
              </span>
              {item.verificationStatus !== 'verified' && (
                <button
                  type="button"
                  onClick={() => decide(item.id, 'verified')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verify
                </button>
              )}
              {item.verificationStatus !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => decide(item.id, 'rejected')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<any[]>([]);

  useEffect(() => {
    api.get('/admin/appointments').then((res) => setAppointments(res.data.appointments || []));
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold text-slate-900">Platform Appointments Ledger</h2>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Date & Slot</th>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">Doctor & Hospital</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {a.date} · {a.timeSlot}
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-slate-900">{a.patientName}</p>
                    <p className="font-mono text-xs text-teal-700">{a.patientMediId}</p>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-700">
                    {a.doctorName} · {a.hospitalName}
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold capitalize text-slate-700">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get(`/admin/audit-logs?action=${encodeURIComponent(filter)}`).then((res) => setLogs(res.data.logs || []));
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Security & Access Audit Logs</h2>
          <p className="text-sm text-slate-600 mt-0.5">Complete system-wide log of authentication, consents, records, and QR scans.</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="all">All Event Types</option>
          <option value="USER_LOGIN">User Sign-Ins</option>
          <option value="CONSENT_REQUESTED">Consent Requested</option>
          <option value="CONSENT_APPROVED">Consent Approved</option>
          <option value="CONSENT_REVOKED">Consent Revoked</option>
          <option value="EMERGENCY_QR_ACCESSED">Emergency QR Scans</option>
          <option value="AUTHORIZED_RECORDS_VIEWED">Authorized Record Views</option>
          <option value="HOSPITAL_VIEWED_AUTHORIZED_PATIENT">Hospital Authorized Views</option>
          <option value="AI_REPORT_EXPLAINED">AI Report Explanations</option>
          <option value="PRESCRIPTION_CREATED">Prescriptions Created</option>
          <option value="CREDENTIALS_VERIFIED">Credentials Verified</option>
          <option value="USER_ROLE_UPDATED">User Role Updates</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Timestamp</th>
                <th className="px-5 py-3 font-medium">Actor</th>
                <th className="px-5 py-3 font-medium">Action</th>
                <th className="px-5 py-3 font-medium">Patient Medi-ID</th>
                <th className="px-5 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-slate-900 font-medium whitespace-nowrap">
                    {l.actorName} ({l.actorRole})
                  </td>
                  <td className="px-5 py-3 font-mono text-sky-900 whitespace-nowrap">{l.action}</td>
                  <td className="px-5 py-3 font-mono text-teal-700 whitespace-nowrap">{l.patientMediId || '—'}</td>
                  <td className="px-5 py-3 text-slate-600">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((res) => setSettings(res.data.settings));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await api.put('/admin/settings', settings);
    setSettings(data.settings);
    setSaved('Platform security & governance settings saved.');
  };

  if (!settings) return <div className="text-sm text-slate-500">Loading settings...</div>;

  return (
    <form onSubmit={handleSave} className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <h2 className="font-display text-lg font-bold text-slate-900">Platform Governance Settings</h2>
      {saved && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{saved}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Default Consent Duration (Hours)</label>
          <input
            type="number"
            min={1}
            max={720}
            value={settings.defaultConsentDurationHours}
            onChange={(e) => setSettings({ ...settings, defaultConsentDurationHours: Number(e.target.value) })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Max Emergency Token Validity (Hours)</label>
          <input
            type="number"
            min={1}
            max={2160}
            value={settings.maxEmergencyTokenHours}
            onChange={(e) => setSettings({ ...settings, maxEmergencyTokenHours: Number(e.target.value) })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Max Medical Upload Size (MB)</label>
          <input
            type="number"
            min={1}
            max={20}
            value={settings.maxUploadSizeMb}
            onChange={(e) => setSettings({ ...settings, maxUploadSizeMb: Number(e.target.value) })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2">
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={settings.requireDoctorVerification}
            onChange={(e) => setSettings({ ...settings, requireDoctorVerification: e.target.checked })}
            className="rounded border-slate-300"
          />
          <span>Require Administrator Verification for New Doctors</span>
        </label>
        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={settings.requireHospitalVerification}
            onChange={(e) => setSettings({ ...settings, requireHospitalVerification: e.target.checked })}
            className="rounded border-slate-300"
          />
          <span>Require Administrator Verification for New Hospitals</span>
        </label>
      </div>

      <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg">
        Save Platform Settings
      </button>
    </form>
  );
}
