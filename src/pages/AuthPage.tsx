import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Brand from '../components/Brand';
import { checkBackendStatus, fetchProfile, register, signIn } from '../lib/data';
import { supabase } from '../lib/supabase';

type AuthMode = 'login' | 'register' | 'forgot' | 'update';

export default function AuthPage({ mode }: { mode: AuthMode }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetSession, setResetSession] = useState(mode !== 'update');
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    if (mode === 'update' && supabase) {
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setResetSession(Boolean(data.session));
      });
    }
    return () => { active = false; };
  }, [mode]);

  const heading = mode === 'login' ? 'Welcome back.' : mode === 'register' ? 'Start with clarity.' : mode === 'update' ? 'Choose a new password.' : 'Reset your access.';
  const subheading = mode === 'login'
    ? 'Sign in to your secure civic account.'
    : mode === 'register'
      ? 'Create a resident account to see verified property records.'
      : mode === 'update'
        ? 'Set a new password for your resident account.'
        : 'We’ll send a secure password reset link to your inbox.';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      if (!supabase) {
        throw new Error('Supabase is not configured for this deployment. Add the project URL and publishable key in Vercel Environment Variables.');
      }

      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/update-password`,
        });
        if (error) throw error;
        setMessage({ type: 'success', text: 'If an account exists for that email, a secure reset link is on its way.' });
        return;
      }

      if (mode === 'update') {
        if (!resetSession) throw new Error('This password reset link is invalid or expired. Request a new link and try again.');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        await supabase.auth.signOut();
        setMessage({ type: 'success', text: 'Your password has been updated. Sign in with your new password.' });
        window.setTimeout(() => navigate('/login', { replace: true }), 1400);
        return;
      }

      const backend = await checkBackendStatus();
      if (backend.state !== 'ready') throw new Error(backend.message);

      if (mode === 'register') {
        const result = await register(email, password, name, phone);
        if (result.needsEmailConfirmation) {
          setMessage({ type: 'success', text: 'Account created. Check your email to confirm the address before signing in.' });
          return;
        }
        const profile = await fetchProfile(result.userId);
        navigate(profile?.role === 'admin' || profile?.role === 'tax_officer' ? '/admin' : '/citizen', { replace: true });
        return;
      }

      const profile = await signIn(email, password);
      await refreshProfile(profile.id);
      navigate(profile.role === 'admin' || profile.role === 'tax_officer' ? '/admin' : '/citizen', { replace: true });
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'The request could not be completed. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-topline">
        <Brand />
        <Link className="back-link" to="/"><ArrowLeft size={15} /> Return to public home</Link>
      </div>
      <div className="auth-grid">
        <section className="auth-story">
          <div className="auth-story-orbit" aria-hidden="true"><span /><span /><span /></div>
          <span className="eyebrow"><i /> CIVIC SERVICES, CONSIDERED</span>
          <h1>Good records.<br /><span>Clear decisions.</span></h1>
          <p>One secure place to understand property tax, follow assessments, and reach the right civic team.</p>
          <div className="auth-proof">
            <ShieldCheck size={17} />
            <span>Protected by your municipal account access</span>
          </div>
          <span className="auth-coordinate">12°58' N&nbsp;&nbsp; 77°35' E</span>
        </section>
        <section className="auth-form-wrap">
          <div className="auth-card">
            <div className="auth-card-top">
              <span className="auth-emblem"><LockKeyhole size={18} /></span>
              <span className="micro-label">SECURE ACCOUNT</span>
            </div>
            <h2>{heading}</h2>
            <p className="auth-description">{subheading}</p>
            <form onSubmit={handleSubmit} className="auth-form">
              {mode === 'register' && (
                <>
                  <label>
                    <span>Full name</span>
                    <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={1} maxLength={120} required />
                  </label>
                  <label>
                    <span>Mobile number</span>
                    <input autoComplete="tel" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} minLength={7} maxLength={32} required />
                  </label>
                </>
              )}
              {mode !== 'update' && <label>
                <span>Email address</span>
                <span className="input-shell"><Mail size={16} /><input autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></span>
              </label>}
              {mode !== 'forgot' && (
                <label>
                  <span>Password</span>
                  <span className="input-shell">
                    <LockKeyhole size={16} />
                    <input
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={8}
                      required
                    />
                    <button className="show-password" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                  {mode === 'register' && <small className="field-note">Use at least 8 characters. Public registration always creates a resident account.</small>}
                  {mode === 'update' && !resetSession && <small className="field-note">Open this page from the latest password-reset email to continue.</small>}
                </label>
              )}
              {message && <div className={`form-message form-message-${message.type}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>}
              <button className="button button-primary auth-submit" type="submit" disabled={busy || (mode === 'update' && !resetSession)}>
                {busy ? 'Please wait…' : mode === 'login' ? 'Sign in securely' : mode === 'register' ? 'Create resident account' : mode === 'update' ? 'Update password' : 'Send reset link'}
                <ArrowUpRight size={17} />
              </button>
            </form>
            <div className="auth-links">
              {mode === 'login' && <Link to="/forgot-password">Forgot password?</Link>}
              {mode === 'register' && <span>Already registered? <Link to="/login">Sign in</Link></span>}
              {mode === 'forgot' && <span>Remembered it? <Link to="/login">Back to sign in</Link></span>}
              {mode === 'update' && <span>Need another link? <Link to="/forgot-password">Request a reset</Link></span>}
              {mode === 'login' && <span>New resident? <Link to="/register">Create account</Link></span>}
            </div>
            <div className="auth-security-note">Your account is protected by Supabase authentication and row-level database policies.</div>
          </div>
        </section>
      </div>
    </main>
  );
}
