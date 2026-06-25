import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { LogIn, UserPlus, Eye, EyeOff, GraduationCap, Building2, ClipboardList, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type Mode = 'signin' | 'signup';

const Login: React.FC = () => {
  const { login, register, isAuthenticated } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');

  // sign-in fields
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');

  // sign-up extra fields
  const [firstName, setFirstName]         = useState('');
  const [lastName, setLastName]           = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPass, setShowPass]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError]             = useState('');
  const [busy, setBusy]               = useState(false);

  if (isAuthenticated) return <Navigate to="/" />;

  const switchMode = (m: Mode) => {
    setMode(m);
    setError('');
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!firstName.trim()) { setError('First name is required'); return; }
      if (password !== confirmPassword) { setError('Passwords do not match'); return; }
      if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        await login(email, password);
      } else {
        await register(firstName, lastName, email, password);
      }
    } catch (err) {
      setError((err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const features = [
    { icon: GraduationCap, title: 'Student Profiles', desc: 'Manage student records, skills and academic history' },
    { icon: Building2,     title: 'Company Network',  desc: 'Connect with 100+ hiring partners in one place' },
    { icon: ClipboardList, title: 'Track Applications', desc: 'Real-time status updates across all placement drives' },
    { icon: TrendingUp,    title: 'Placement Analytics', desc: 'Insights and reports to improve outcomes' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #0d9488 100%)' }}>

        {/* Decorative circles */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-10"
          style={{ background: 'rgba(255,255,255,0.3)' }} />
        <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] rounded-full opacity-10"
          style={{ background: 'rgba(255,255,255,0.2)' }} />
        <div className="absolute top-1/3 right-0 w-64 h-64 rounded-full opacity-5"
          style={{ background: 'rgba(255,255,255,0.4)' }} />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-white font-bold text-lg tracking-wide">PlaceTrack</span>
            </div>
          </div>

          {/* Hero text */}
          <div>
            <h1 className="text-4xl font-extrabold text-white leading-tight mb-4">
              Connecting Talent<br />with Opportunity
            </h1>
            <p className="text-blue-100 text-lg mb-10 leading-relaxed">
              The all-in-one placement management platform for colleges, companies and students.
            </p>

            {/* Feature list */}
            <div className="space-y-5">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.15)' }}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-sm">{title}</p>
                    <p className="text-blue-200 text-sm">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer quote */}
          <p className="text-blue-300 text-sm">
            "Empowering students to launch careers that matter."
          </p>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 bg-gray-50">
        <div className="w-full max-w-md">

          {/* Mobile brand */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#0d9488)' }}>
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-800 text-lg">PlaceTrack</span>
          </div>

          {/* Card */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">

            {/* Tab bar */}
            <div className="flex">
              <button
                onClick={() => switchMode('signin')}
                className={`flex-1 py-4 text-sm font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-white text-primary-600 border-b-2 border-primary-600'
                    : 'bg-gray-50 text-gray-500 hover:text-gray-700'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => switchMode('signup')}
                className={`flex-1 py-4 text-sm font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-white text-primary-600 border-b-2 border-primary-600'
                    : 'bg-gray-50 text-gray-500 hover:text-gray-700'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                {mode === 'signin' ? 'Welcome back' : 'Join PlaceTrack'}
              </h2>
              <p className="text-gray-500 text-sm mb-6">
                {mode === 'signin'
                  ? 'Sign in to access your placement dashboard'
                  : 'Create a free student account to get started'}
              </p>

              {/* Error */}
              {error && (
                <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  <span className="mt-0.5">⚠</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name row — signup only */}
                {mode === 'signup' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                        First Name
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="given-name"
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                        placeholder="John"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm
                          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                          transition placeholder-gray-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                        Last Name
                      </label>
                      <input
                        type="text"
                        autoComplete="family-name"
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                        placeholder="Doe"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm
                          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                          transition placeholder-gray-400"
                      />
                    </div>
                  </div>
                )}

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm
                      focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                      transition placeholder-gray-400"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'Min. 6 characters' : '••••••••'}
                      className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-gray-300 text-sm
                        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                        transition placeholder-gray-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Confirm password — signup only */}
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-gray-300 text-sm
                          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                          transition placeholder-gray-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg
                    text-white text-sm font-semibold transition-all mt-2
                    disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{
                    background: busy
                      ? '#6b7280'
                      : 'linear-gradient(135deg, #1d4ed8 0%, #0d9488 100%)',
                  }}
                >
                  {busy ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
                    </>
                  ) : mode === 'signin' ? (
                    <><LogIn size={16} /> Sign In</>
                  ) : (
                    <><UserPlus size={16} /> Create Account</>
                  )}
                </button>
              </form>

              {/* Switch mode link */}
              <p className="text-center text-sm text-gray-500 mt-5">
                {mode === 'signin' ? (
                  <>Don't have an account?{' '}
                    <button onClick={() => switchMode('signup')}
                      className="text-primary-600 font-semibold hover:underline">
                      Sign up free
                    </button>
                  </>
                ) : (
                  <>Already have an account?{' '}
                    <button onClick={() => switchMode('signin')}
                      className="text-primary-600 font-semibold hover:underline">
                      Sign in
                    </button>
                  </>
                )}
              </p>

              {/* Demo credentials hint — signin only */}
              {mode === 'signin' && (
                <div className="mt-6 p-3.5 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-xs font-semibold text-blue-700 mb-1.5">Demo credentials</p>
                  <div className="space-y-1 text-xs text-blue-600">
                    <p><span className="font-medium">Admin:</span> admin@test.com / admin123</p>
                    <p><span className="font-medium">Student:</span> create one using Sign Up →</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            © {new Date().getFullYear()} PlaceTrack · Placement Management System
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
