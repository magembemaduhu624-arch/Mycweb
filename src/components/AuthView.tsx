import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, UserPlus, Wrench } from 'lucide-react';
import type { AuthUser, UserRole } from '../types';
import { CAMPUS_ASSETS, UNIVERSITY_DEPARTMENTS } from '../lib/constants';
import { apiRequest, setAuthToken } from '../lib/api';
import { BrandLogo, SafeImage } from './ui';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  initialRole: UserRole;
  onBackHome: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthView({
  initialMode,
  initialRole,
  onBackHome,
  onAuthenticated,
}: AuthViewProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>(
    initialRole === 'student' ? initialMode : 'login',
  );
  const [showPassword, setShowPassword] = useState(false);

  // Admin setup status
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [checkingAdminStatus, setCheckingAdminStatus] = useState(false);

  // Shared form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState(UNIVERSITY_DEPARTMENTS[0]);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCheckingAdminStatus(true);
    apiRequest<{ setupRequired: boolean }>('/api/auth/admin-status')
      .then((res) => setAdminSetupRequired(res.setupRequired))
      .catch(() => setAdminSetupRequired(false))
      .finally(() => setCheckingAdminStatus(false));
  }, []);

  function switchRole(nextRole: UserRole) {
    setRole(nextRole);
    setError('');
    if (nextRole !== 'student') {
      setMode('login');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (role === 'admin' && adminSetupRequired) {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/setup-admin', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }

      if (role === 'student' && mode === 'register') {
        const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, studentId, department, phone, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }

      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, role }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const isFirstTimeAdminSetup = role === 'admin' && adminSetupRequired && !checkingAdminStatus;
  const isStudentRegister = role === 'student' && mode === 'register';

  return (
    <div className="min-h-screen bg-[#F4F7FB] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden sidebar-gradient p-10 text-white lg:col-span-5 lg:flex">
        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-100 transition-colors hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <div className="mt-10">
            <BrandLogo inverted />
          </div>
          <h1
            className="mt-8 font-display text-3xl font-extrabold leading-tight tracking-tight text-white"
            style={{ textWrap: 'balance' }}
          >
            Unified campus maintenance reporting for every department.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100">
            Sign in with your university role to submit maintenance issues, coordinate technician
            assignments, and maintain complete service records.
          </p>
        </div>

        <div className="relative z-10 mt-10 overflow-hidden rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-xs">
          <div className="h-44 overflow-hidden rounded-lg">
            <SafeImage
              src={CAMPUS_ASSETS.heroBuilding}
              alt="FIX CAMPUS university grounds"
              className="h-full w-full object-cover"
              fallbackTitle="FIX CAMPUS Portal"
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-blue-100">
            <span>Facilities &amp; Operations</span>
            <span>Role-based access control</span>
          </div>
        </div>
      </aside>

      {/* Right Auth Form */}
      <main className="flex min-h-screen flex-col justify-center px-6 py-10 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-[460px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <BrandLogo />
            <button
              type="button"
              onClick={onBackHome}
              className="text-sm font-medium text-[#0A3D8F]"
            >
              Home
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 sm:p-9">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B2545]">
              {isFirstTimeAdminSetup
                ? 'Set up administrator account'
                : isStudentRegister
                  ? 'Create student account'
                  : `Sign in as ${role === 'admin' ? 'Administrator' : role === 'technician' ? 'Technician' : 'Student'}`}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {isFirstTimeAdminSetup
                ? 'No administrator password is configured yet. Claim the primary admin account now to unlock full dashboard management.'
                : isStudentRegister
                  ? 'Register with your university student ID to report and track maintenance problems.'
                  : 'Select your role and enter your account credentials to continue.'}
            </p>

            {/* Role Segmented Switch */}
            <div className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {(['student', 'admin', 'technician'] as UserRole[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => switchRole(item)}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    role === item
                      ? 'bg-white text-[#0A3D8F] shadow-sm'
                      : 'text-slate-600 hover:text-[#0B2545]'
                  }`}
                >
                  {item === 'admin' ? 'Admin' : item === 'technician' ? 'Technician' : 'Student'}
                </button>
              ))}
            </div>

            {role === 'student' && (
              <div className="mt-5 flex items-center gap-4 border-b border-slate-100 pb-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`inline-flex items-center gap-1.5 pb-1 transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'border-b-2 border-[#0A3D8F] text-[#0A3D8F]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`inline-flex items-center gap-1.5 pb-1 transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'border-b-2 border-[#0A3D8F] text-[#0A3D8F]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Register Student
                </button>
              </div>
            )}

            {isFirstTimeAdminSetup && (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-[#EFF6FF] p-3.5 text-xs text-[#0A3D8F]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  This one-time setup form creates the administrator login and locks automatically
                  once claimed. Passwords are stored securely with salted scrypt hashing.
                </span>
              </div>
            )}

            {role === 'technician' && (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#0A3D8F]" />
                <span>
                  Technician login credentials are created and managed by the Campus Administrator
                  inside <strong>Manage Technicians</strong>.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {(isFirstTimeAdminSetup || isStudentRegister) && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isFirstTimeAdminSetup ? 'Dr. Robert Hayes' : 'Maya Patel'}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  />
                </div>
              )}

              {isStudentRegister && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-student-id"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Student ID
                    </label>
                    <input
                      id="auth-student-id"
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="STU-2026-1042"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Phone (Optional)
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 392-1104"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                  </div>
                </div>
              )}

              {isStudentRegister && (
                <div>
                  <label
                    htmlFor="auth-department"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Department / Faculty
                  </label>
                  <select
                    id="auth-department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  >
                    {UNIVERSITY_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === 'admin'
                      ? 'admin@fixcampus.edu'
                      : role === 'technician'
                        ? 'tech@fixcampus.edu'
                        : 'student@university.edu'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isFirstTimeAdminSetup ? 8 : isStudentRegister ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isFirstTimeAdminSetup
                        ? 'Create a password (min 8 characters)'
                        : isStudentRegister
                          ? 'At least 6 characters'
                          : 'Enter your password'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0A3D8F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#083273] disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : isFirstTimeAdminSetup
                    ? 'Claim Administrator Account'
                    : isStudentRegister
                      ? 'Create Account'
                      : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
