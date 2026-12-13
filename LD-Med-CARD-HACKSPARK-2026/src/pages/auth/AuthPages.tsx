import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { useAuth, type UserRole } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../services/api';
import { PublicNavbar } from '../../components/PublicNavbar';

const DEMO_ACCOUNTS: Array<{ label: string; role: string; email: string; password: string; note: string }> = [
  { label: 'Demo Patient', role: 'Arjun Mehta', email: 'patient@demo.mediprofile.in', password: 'Patient@2026', note: 'MP-2026-000101' },
  { label: 'Demo Doctor', role: 'Dr. Ananya Sharma', email: 'doctor@demo.mediprofile.in', password: 'Doctor@2026', note: 'Cardiology · Verified' },
  { label: 'Demo Hospital', role: 'Metro Care Hospital', email: 'hospital@demo.mediprofile.in', password: 'Hospital@2026', note: 'Mumbai · Verified' },
  { label: 'Demo Admin', role: 'Dr. Kavita Rao', email: 'admin@demo.mediprofile.in', password: 'Admin@2026', note: 'System Console' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password reset workflow state
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetNotice, setResetNotice] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPassword);
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetNotice('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetNotice(
        data.demoResetCode
          ? `${data.message} Local demo verification code: ${data.demoResetCode}`
          : data.message
      );
      if (data.demoResetCode) setResetCode(data.demoResetCode);
      setResetStep('confirm');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/reset-password', {
        code: resetCode,
        newPassword: resetNewPassword,
      });
      setResetNotice(data.message);
      setShowReset(false);
      setResetStep('request');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8">
          {!showReset ? (
            <>
              <h1 className="font-display text-2xl font-bold text-slate-900">Sign in to LD Med-CARD</h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Access your role-protected Patient, Doctor, Hospital, or Administrator portal.
              </p>

              {resetNotice && (
                <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{resetNotice}</span>
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-sm font-medium text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowReset(true);
                        setError('');
                        setResetNotice('');
                      }}
                      className="text-xs font-medium text-sky-800 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-6 text-sm text-slate-600 text-center">
                New to LD Med-CARD?{' '}
                <Link to="/register" className="font-semibold text-sky-800 hover:underline">
                  Create an account
                </Link>
              </p>
            </>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => {
                  setShowReset(false);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>
              <h2 className="mt-3 font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-sky-800" />
                Reset Account Password
              </h2>

              {error && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
              )}
              {resetNotice && (
                <div className="mt-4 p-3 rounded-lg bg-sky-50 border border-sky-200 text-sm text-sky-900">
                  {resetNotice}
                </div>
              )}

              {resetStep === 'request' ? (
                <form onSubmit={handleRequestReset} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Registered Email</label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
                  >
                    Generate Reset Code
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Verification Code</label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">New Password (min 8 chars)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 rounded-lg"
                  >
                    Confirm New Password
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Synthetic Demo Accounts Panel */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8">
          <p className="text-xs font-semibold text-teal-700">Synthetic Hackathon Demo Accounts</p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Test all four role portals immediately
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Click any synthetic demo account below to authenticate via real JWT + bcrypt backend verification. All
            patient data shown is completely synthetic.
          </p>

          <div className="mt-6 space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.email}
                className="p-4 rounded-lg border border-slate-200 hover:border-sky-300 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {acc.label} · {acc.role}
                  </p>
                  <p className="font-mono text-xs text-slate-600 mt-0.5">
                    {acc.email} · {acc.note}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickDemo(acc.email, acc.password)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-sky-900 bg-white border border-slate-300 hover:bg-sky-50 hover:border-sky-400 rounded-lg whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('patient');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    // Patient
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    // Doctor
    qualification: '',
    specialization: '',
    registrationNumber: '',
    hospitalAffiliation: '',
    // Hospital
    hospitalName: '',
    city: '',
    emergencyPhone: '',
    bedCapacity: '',
  });

  const update = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register({ role, ...form });
      navigate(`/${user.role}/dashboard`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">Create an LD Med-CARD Account</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Patients receive a unique Medi-ID automatically. Doctor and hospital accounts are submitted for
            administrator credential verification.
          </p>

          {/* Role Switcher */}
          <div className="mt-6 grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['patient', 'doctor', 'hospital'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError('');
                }}
                className={`py-2 text-sm font-medium rounded-md capitalize transition-colors ${
                  role === r ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {role !== 'hospital' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => update('fullName', e.target.value)}
                    placeholder={role === 'doctor' ? 'Dr. Full Name' : 'Patient Full Name'}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Hospital Name</label>
                  <input
                    type="text"
                    required
                    value={form.hospitalName}
                    onChange={(e) => update('hospitalName', e.target.value)}
                    placeholder="City Medical Center"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mobile / Phone Number</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="+91-98XXX-XXXXX"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {role === 'patient' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={(e) => update('dateOfBirth', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Gender (optional)</label>
                    <select
                      value={form.gender}
                      onChange={(e) => update('gender', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Prefer not to specify</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Blood Group (optional)</label>
                    <select
                      value={form.bloodGroup}
                      onChange={(e) => update('bloodGroup', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Not specified</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Residential Address</label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => update('address', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Name</label>
                    <input
                      type="text"
                      required
                      value={form.emergencyContactName}
                      onChange={(e) => update('emergencyContactName', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      required
                      value={form.emergencyContactPhone}
                      onChange={(e) => update('emergencyContactPhone', e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={form.emergencyContactRelation}
                      onChange={(e) => update('emergencyContactRelation', e.target.value)}
                      placeholder="Spouse / Parent"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </>
            )}

            {role === 'doctor' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Qualification</label>
                  <input
                    type="text"
                    required
                    value={form.qualification}
                    onChange={(e) => update('qualification', e.target.value)}
                    placeholder="MBBS, MD"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Specialization</label>
                  <input
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) => update('specialization', e.target.value)}
                    placeholder="Cardiology"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Medical Registration Number</label>
                  <input
                    type="text"
                    required
                    value={form.registrationNumber}
                    onChange={(e) => update('registrationNumber', e.target.value)}
                    placeholder="NMC-IND-2026-XXXXX"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Hospital Affiliation</label>
                  <input
                    type="text"
                    required
                    value={form.hospitalAffiliation}
                    onChange={(e) => update('hospitalAffiliation', e.target.value)}
                    placeholder="Metro Care Hospital"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            {role === 'hospital' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Hospital Registration Number</label>
                  <input
                    type="text"
                    required
                    value={form.registrationNumber}
                    onChange={(e) => update('registrationNumber', e.target.value)}
                    placeholder="HOSP-MH-2026-XXXX"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => update('address', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Helpline</label>
                  <input
                    type="tel"
                    value={form.emergencyPhone}
                    onChange={(e) => update('emergencyPhone', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Bed Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={form.bedCapacity}
                    onChange={(e) => update('bedCapacity', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 disabled:opacity-60 rounded-lg transition-colors"
            >
              {loading ? 'Creating account...' : `Register as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 text-center">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-sky-800 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
