import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidLumsEmail } from '../lib/slug';
import { DEMO_SELLER_PROFILE } from '../data/seedBusinesses';

export function AuthPage() {
  const { user, isDemoMode, signInDemoSeller, sendMagicLink, signInWithPassword, signUpWithPassword } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<'magic' | 'password'>('magic');
  const [passwordMode, setPasswordMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleDemoQuickSignIn = () => {
    signInDemoSeller(DEMO_SELLER_PROFILE.lums_email, DEMO_SELLER_PROFILE.full_name);
    showToast(`Signed in as ${DEMO_SELLER_PROFILE.full_name} (Demo Seller)`);
    navigate('/dashboard', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!isValidLumsEmail(email)) {
      setError('Seller accounts require a verified @lums.edu.pk email.');
      return;
    }

    setSubmitting(true);
    try {
      if (isDemoMode || authTab === 'magic') {
        const res = await sendMagicLink(email, fullName);
        if (isDemoMode) {
          showToast(res.message);
          navigate('/dashboard', { replace: true });
        } else {
          setSuccessMsg(res.message);
        }
      } else if (passwordMode === 'signin') {
        await signInWithPassword(email, password);
        showToast('Welcome back to your LUMS seller dashboard!');
        navigate('/dashboard', { replace: true });
      } else {
        const res = await signUpWithPassword(email, password, fullName);
        if (res.needsVerification) {
          setSuccessMsg(
            `Verification link sent to ${email.trim().toLowerCase()}. Confirm your LUMS inbox to activate your seller account.`,
          );
        } else {
          showToast('Account created! Welcome to LUMS Marketplace.');
          navigate('/dashboard', { replace: true });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (/rate limit/i.test(msg)) {
        setError(
          'Email rate limit reached on the free email server. Wait a few minutes or try Password sign-in if you already have an account.',
        );
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 bg-dot-grid-subtle">
      <div className="pointer-events-none absolute top-16 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-emerald-500/8 blur-3xl" />

      <div className="relative w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>@lums.edu.pk Seller Verification</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F4F5]">
            List your campus business
          </h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Buyers browse without logging in. Only verified LUMS students can publish and manage
            storefronts.
          </p>
        </div>

        {/* Demo Mode Instant Test Banner */}
        {isDemoMode && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-emerald-200">
                  Demo Mode Active — Test Instantly
                </p>
                <p className="mt-0.5 text-xs text-emerald-200/75">
                  Sign in with 1 click to test the seller dashboard, status toggles, and 3-step
                  listing builder with 3 pre-owned LUMS shops.
                </p>
                <button
                  type="button"
                  onClick={handleDemoQuickSignIn}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#052E1E] transition-colors hover:bg-[#14C98D]"
                >
                  <span>Continue as Demo LUMS Seller (28100042@lums.edu.pk)</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Auth Card */}
        <div className="rounded-2xl border border-[#222228] bg-[#111114] p-5 sm:p-6 shadow-2xl">
          {!isDemoMode && (
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-[#222228] bg-[#09090B] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('magic');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  authTab === 'magic' ? 'bg-[#18181C] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Email Link (OTP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('password');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  authTab === 'password'
                    ? 'bg-[#18181C] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Password
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="lums-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                LUMS Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="lums-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="28100042@lums.edu.pk"
                  className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] pl-9 pr-3 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Only <span className="font-mono text-zinc-400">@lums.edu.pk</span> domains are
                accepted. Your email stays private and is never shown publicly.
              </p>
            </div>

            {(isDemoMode || authTab === 'magic' || passwordMode === 'signup') && (
              <div>
                <label htmlFor="full-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Your Name <span className="text-zinc-500">(optional)</span>
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ali Hassan"
                  className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                />
              </div>
            )}

            {!isDemoMode && authTab === 'password' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-xs font-medium text-zinc-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setPasswordMode((m) => (m === 'signin' ? 'signup' : 'signin'))
                    }
                    className="text-[11px] text-emerald-400 hover:underline"
                  >
                    {passwordMode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
                  </button>
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200 disabled:opacity-50"
            >
              <span>
                {submitting
                  ? 'Verifying...'
                  : isDemoMode
                    ? 'Continue with LUMS Email'
                    : authTab === 'magic'
                      ? 'Send Verification Link'
                      : passwordMode === 'signin'
                        ? 'Sign In'
                        : 'Create Seller Account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
