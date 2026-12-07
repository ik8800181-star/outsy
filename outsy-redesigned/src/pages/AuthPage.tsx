import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GLOBAL_CITIES } from '../data/catalog';
import { useOutsy } from '../context/OutsyContext';
import {
  requestPasswordReset,
  signInUser,
  signUpUser,
} from '../lib/dataService';
import { Button, OutsyLogo } from '../components/ui/Primitives';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authMode, refreshAll, handleQuickDemoLogin } = useOutsy();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('Lahore');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await signInUser({ email, password });
        if (res.error) {
          setError(res.error);
        } else {
          await refreshAll();
          navigate(redirectTo);
        }
      } else if (mode === 'signup') {
        const res = await signUpUser({ email, password, name, username, city });
        if (res.error) {
          setError(res.error);
        } else if (res.needsVerification) {
          setMessage('Account created! Please check your email inbox to verify your address.');
        } else {
          await refreshAll();
          navigate(redirectTo);
        }
      } else {
        const res = await requestPasswordReset(email);
        if (res.ok) setMessage(res.message);
        else setError(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const onQuickDemo = async () => {
    setBusy(true);
    await handleQuickDemoLogin();
    setBusy(false);
    navigate(redirectTo);
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <OutsyLogo />
          <h1 className="font-display text-2xl font-bold text-[#0B132B] pt-2">
            {mode === 'login'
              ? 'Sign in to Outsy'
              : mode === 'signup'
              ? 'Create your Outsy account'
              : 'Reset your password'}
          </h1>
          <p className="text-xs text-slate-600">
            {authMode === 'supabase'
              ? 'Secured with Supabase Authentication.'
              : 'Running in Local Demo Mode — accounts persist locally in your browser.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8F9FA] rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setMessage(null);
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-600'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
              setMessage(null);
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'signup' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        {message && (
          <p className="text-xs text-[#3F6212] bg-[#F7FEE7] border border-lime-200 rounded-lg px-3 py-2">
            {message}
          </p>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">Username</label>
                  <input
                    required
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="alexmorgan"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {GLOBAL_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-medium text-slate-700 block mb-1">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">Password</label>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'signup'
              ? 'Create Account'
              : 'Send Reset Link'}
          </Button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          {mode !== 'reset' ? (
            <button
              type="button"
              onClick={() => setMode('reset')}
              className="hover:text-[#0B132B] cursor-pointer"
            >
              Forgot password?
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="hover:text-[#0B132B] cursor-pointer"
            >
              Back to login
            </button>
          )}
        </div>

        {authMode === 'demo' && (
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <Button
              type="button"
              variant="navy"
              className="w-full"
              onClick={onQuickDemo}
              disabled={busy}
            >
              Continue with Instant Demo Account
            </Button>
            <p className="text-[11px] text-slate-500 text-center">
              Tests hosting, join requests, saved items, and notifications immediately.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
