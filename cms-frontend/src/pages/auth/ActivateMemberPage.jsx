import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';

const panel = { background: 'var(--mcc-surface, #fff)', padding: 'clamp(20px, 6vw, 40px)', width: 'min(100%, 480px)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 18 };
const formStyle = { display: 'grid', gap: 14 };
const fieldStyle = { display: 'grid', gap: 5, fontWeight: 600 };
const inputStyle = { width: '100%', minHeight: 44, padding: '8px 12px', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 8, font: 'inherit' };

export default function ActivateMemberPage() {
  const location = useLocation();
  const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [outcome, setOutcome] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (token && (password !== confirmation || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password))) {
      setError(password !== confirmation ? 'Passwords must match.' : 'Use uppercase and lowercase letters and a number.');
      return;
    }
    setBusy(true);
    try {
      const endpoint = token ? 'confirm' : 'request';
      const payload = token ? { token, new_password: password } : { name: name.trim(), email: email.trim() };
      const { data } = await axiosInstance.post(`/auth/member-activation/${endpoint}`, payload);
      setOutcome(data.data.message);
      setPassword('');
      setConfirmation('');
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not continue activation. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mcc-auth" style={{ display: 'grid', placeItems: 'center', padding: '24px 16px', minHeight: '100dvh', background: 'var(--mcc-canvas, #f8fafc)' }}>
      <section style={panel} aria-labelledby="activation-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#005599', fontWeight: 800 }}>
          <img src={`${process.env.PUBLIC_URL}/logo.jpg`} alt="" width="36" height="36" style={{ borderRadius: 9 }} /> PLWM-MCC
        </div>
        <h1 id="activation-title" style={{ marginBottom: 8 }}>{token ? 'Verify email and choose a password' : 'Activate member account'}</h1>
        {outcome ? <p role="status">{outcome}</p> : (
          <>
            <p style={{ color: 'var(--mcc-secondary, #52647a)' }}>
              {token ? 'We will check your email against the church roster before opening your account.' : 'Enter your name and an email you can open. An activation link will verify the address.'}
            </p>
            <form onSubmit={submit} style={formStyle} aria-busy={busy}>
              {token ? (
                <>
                  <label style={fieldStyle}>New password
                    <input style={inputStyle} type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" aria-describedby="activation-password-help" required />
                  </label>
                  <small id="activation-password-help">Use at least 8 characters, with uppercase, lowercase, and a number.</small>
                  <label style={fieldStyle}>Confirm password
                    <input style={inputStyle} type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" required />
                  </label>
                </>
              ) : (
                <>
                  <label style={fieldStyle}>Name as listed with the church
                    <input style={inputStyle} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={200} required />
                  </label>
                  <label style={fieldStyle}>Email
                    <input style={inputStyle} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={150} required />
                  </label>
                </>
              )}
              {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
              <button type="submit" className="mcc-btn-primary" disabled={busy} style={{ minHeight: 44 }}>
                {busy ? 'Please wait…' : token ? 'Verify and continue' : 'Email activation link'}
              </button>
            </form>
          </>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', marginTop: 20 }}>
          <Link to="/login">Back to sign in</Link>
          {token && <Link to="/activate-member" replace onClick={() => { setOutcome(''); setError(''); }}>Request a new link</Link>}
        </div>
      </section>
    </main>
  );
}
