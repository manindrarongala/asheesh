import { Calculator, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { customerApi, type ApiUser } from '../api/customerApi';

interface LoginPageProps {
  businessName: string;
  onLogin: (user: ApiUser, token: string, keepLoggedIn: boolean) => void;
}

const ALLOWED_ACCOUNTANT_NUMBERS = ['0000011111', '1111100000'];

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: '44px',
  padding: '0 14px',
  borderRadius: '8px',
  border: '1px solid #e5e7eb',
  background: '#eceef1',
  fontSize: '13.5px',
  outline: 'none',
};

export function LoginPage({ businessName, onLogin }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'accountant'>('login');
  const [accountantStep, setAccountantStep] = useState<'number' | 'credentials'>('number');
  const [accountantNumber, setAccountantNumber] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'accountant') {
      if (accountantStep === 'number') {
        const trimmed = accountantNumber.trim();
        if (!ALLOWED_ACCOUNTANT_NUMBERS.includes(trimmed)) {
          setErrorMsg('Invalid Accountant Number. Access denied.');
          return;
        }
        setAccountantStep('credentials');
        setPassword('');
        return;
      }

      if (!email.trim() || password.length < 6) {
        setErrorMsg('Enter your Email and Password (min 6 chars).');
        return;
      }

      setLoading(true);
      try {
        try {
          const res = await customerApi.register({
            name: 'Accountant',
            phone: accountantNumber.trim(),
            email: email.trim(),
            password,
            role: 'ACCOUNTANT',
          });
          onLogin(res.user, res.access_token, keepLoggedIn);
        } catch (regErr) {
          if (
            regErr instanceof Error &&
            regErr.message.toLowerCase().includes('already registered')
          ) {
            const loginRes = await customerApi.login({
              identifier: email.trim(),
              password,
            });
            onLogin(loginRes.user, loginRes.access_token, keepLoggedIn);
          } else {
            throw regErr;
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Accountant authentication failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim() || !phone.trim() || !email.trim() || password.length < 6) {
        setErrorMsg('Enter Name, Phone Number, Email, and Password (min 6 chars).');
        return;
      }
    } else if (!identifier.trim() || !password.trim()) {
      setErrorMsg('Please enter your Email/Phone and Password.');
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await customerApi.register({
              name: fullName.trim(),
              phone: phone.trim(),
              email: email.trim(),
              password,
              role: 'ADMIN',
            })
          : await customerApi.login({
              identifier: identifier.trim(),
              password,
            });
      onLogin(res.user, res.access_token, keepLoggedIn);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        background: '#ffffff',
      }}
    >
      {/* Left Showcase Panel */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#111827',
          color: '#ffffff',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            flex: 1,
            background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 55%, #3b82f6 100%)',
            padding: '36px 0 0 36px',
            display: 'flex',
            alignItems: 'flex-end',
            position: 'relative',
            overflow: 'hidden',
            minHeight: '340px',
          }}
        >
          <svg
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.16 }}
            viewBox="0 0 600 400"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="120" cy="80" r="140" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx="120" cy="80" r="210" stroke="#ffffff" strokeWidth="1" />
            <circle cx="520" cy="300" r="160" stroke="#ffffff" strokeWidth="1.5" />
          </svg>

          <div
            style={{
              width: '100%',
              background: '#161b26',
              borderTopLeftRadius: '14px',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRight: 'none',
              borderBottom: 'none',
              padding: '18px 20px',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.45)',
              position: 'relative',
              zIndex: 2,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Welcome back, {businessName}</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>Business Overview</div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} />
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '14px' }}>
              <div style={{ background: '#1e2636', padding: '10px 12px', borderRadius: '10px' }}>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>Total Purchases</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#fbbf24', marginTop: '2px' }}>₹1,45,000</div>
              </div>
              <div style={{ background: '#1e2636', padding: '10px 12px', borderRadius: '10px' }}>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>Total Sales</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>₹2,10,000</div>
              </div>
              <div style={{ background: '#1e2636', padding: '10px 12px', borderRadius: '10px' }}>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>Active Stock</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#60a5fa', marginTop: '2px' }}>3,300 KG</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '10px' }}>
              <div style={{ background: '#1e2636', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontSize: '10.5px', color: '#cbd5e1', fontWeight: 600, marginBottom: '8px' }}>
                  Monthly Analytics
                </div>
                <svg viewBox="0 0 220 65" style={{ width: '100%', height: '65px' }}>
                  <path d="M0 52 Q35 28 70 38 T140 20 T220 12" fill="none" stroke="#6366f1" strokeWidth="2.5" />
                  <path d="M0 58 Q45 45 85 48 T160 32 T220 28" fill="none" stroke="#22c55e" strokeWidth="2" strokeDasharray="4 3" />
                </svg>
              </div>
              <div style={{ background: '#1e2636', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="56" height="56" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="20" fill="none" stroke="#334155" strokeWidth="7" />
                  <circle cx="28" cy="28" r="20" fill="none" stroke="#3b82f6" strokeWidth="7" strokeDasharray="85 126" />
                  <circle cx="28" cy="28" r="20" fill="none" stroke="#f59e0b" strokeWidth="7" strokeDasharray="41 126" strokeDashoffset="-85" />
                </svg>
                <span style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>Stock Split</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ padding: '32px 36px 36px', background: '#131824' }}>
          <h2 style={{ fontSize: '28px', fontWeight: 800, lineHeight: 1.2, marginBottom: '12px', color: '#ffffff' }}>
            Business Management
            <br />
            Made Simple
          </h2>
          <p style={{ fontSize: '13.5px', color: '#94a3b8', lineHeight: 1.6, maxWidth: '420px' }}>
            Streamline operations across departments with one integrated platform that handles
            everything from finance to inventory management.
          </p>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '32px 44px',
          background: '#ffffff',
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 14px',
              borderRadius: '8px',
              background: '#f3f4f6',
              fontSize: '13px',
              fontWeight: 700,
              color: '#111827',
              marginBottom: '32px',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path
                d="M16 3L20.2 6.8L25.6 6.4L26.6 11.7L30 16L26.6 20.3L25.6 25.6L20.2 25.2L16 29L11.8 25.2L6.4 25.6L5.4 20.3L2 16L5.4 11.7L6.4 6.4L11.8 6.8L16 3Z"
                fill="#EA8C1E"
              />
              <circle cx="16" cy="16" r="3" fill="#13263B" />
            </svg>
            <span>{businessName}</span>
          </div>

          <div style={{ maxWidth: '420px', margin: '0 auto' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#111827', marginBottom: '18px' }}>
              {mode === 'login' && 'Login to Your Account'}
              {mode === 'signup' && 'Create Admin Account'}
              {mode === 'accountant' && 'Accountant Access'}
            </h1>

            {errorMsg && (
              <div
                style={{
                  marginBottom: '14px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: '#fee2e2',
                  color: '#b91c1c',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {mode === 'accountant' && accountantStep === 'number' && (
                <div>
                  <div
                    style={{
                      marginBottom: '12px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '12.5px',
                      lineHeight: 1.45,
                    }}
                  >
                    <strong>First-time Accountant setup:</strong> Enter your Accountant Number once to register. Already registered?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setAccountantStep('number');
                        setErrorMsg('');
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: '#1d4ed8',
                        fontWeight: 700,
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Log in with Email &amp; Password
                    </button>
                    .
                  </div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Accountant Number <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Accountant Number (one-time)"
                    value={accountantNumber}
                    onChange={(e) => {
                      setAccountantNumber(e.target.value);
                      setErrorMsg('');
                    }}
                    required
                    style={inputStyle}
                  />
                </div>
              )}

              {mode === 'accountant' && accountantStep === 'credentials' && (
                <>
                  <div style={{ padding: '10px 12px', borderRadius: '8px', background: '#f0fdf4', color: '#15803d', fontSize: '12.5px', fontWeight: 600 }}>
                    Accountant Number verified ({accountantNumber}). Enter Email &amp; Password to continue.
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                      Email <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="email"
                      placeholder="Enter Accountant Email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMsg('');
                      }}
                      required
                      style={inputStyle}
                    />
                  </div>
                </>
              )}

              {mode === 'signup' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                      Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Your Full Name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setErrorMsg('');
                      }}
                      required
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                      Admin Phone Number <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="Enter Authorized Admin Phone Number"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setErrorMsg('');
                      }}
                      required
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                      Email <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="email"
                      placeholder="Enter Your Email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMsg('');
                      }}
                      required
                      style={inputStyle}
                    />
                  </div>
                </>
              )}

              {mode === 'login' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                    Email or Phone Number <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter Your Email or Phone Number"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      setErrorMsg('');
                    }}
                    required
                    style={inputStyle}
                  />
                </div>
              )}

              {(mode === 'login' ||
                mode === 'signup' ||
                (mode === 'accountant' && accountantStep === 'credentials')) && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                      Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder={
                          mode === 'login'
                            ? 'Enter Your Password'
                            : 'Create Password (min 6 chars)'
                        }
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        required
                        style={{ ...inputStyle, padding: '0 42px 0 14px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          border: 'none',
                          background: 'none',
                          color: '#374151',
                          cursor: 'pointer',
                          display: 'inline-flex',
                        }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#374151', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={keepLoggedIn}
                        onChange={(e) => setKeepLoggedIn(e.target.checked)}
                      />
                      Keep me Logged in on this Device.
                    </label>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  height: '44px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(90deg, #0b1020 0%, #161f36 100%)',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  marginTop: '4px',
                }}
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log in'
                    : mode === 'signup'
                      ? 'Create Admin Account'
                      : accountantStep === 'number'
                        ? 'Verify Accountant Number'
                        : 'Enter as Accountant'}
              </button>
            </form>

            <div style={{ textAlign: 'center', fontSize: '12.5px', color: '#4b5563', marginTop: '16px' }}>
              {mode === 'login' ? (
                <>
                  Don&apos;t Have an Account ?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setErrorMsg('');
                    }}
                    style={{ border: 'none', background: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', fontSize: '12.5px' }}
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Back to{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setAccountantStep('number');
                      setErrorMsg('');
                    }}
                    style={{ border: 'none', background: 'none', color: '#2563eb', fontWeight: 600, cursor: 'pointer', fontSize: '12.5px' }}
                  >
                    Log in
                  </button>
                </>
              )}
            </div>

            {mode !== 'accountant' && (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '22px 0 16px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
                  <span style={{ fontSize: '12px', color: '#6b7280' }}>Or login with</span>
                  <div style={{ flex: 1, height: '1px', background: '#e5e7eb' }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('accountant');
                      setAccountantStep('number');
                      setAccountantNumber('');
                      setErrorMsg('');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 22px',
                      borderRadius: '999px',
                      border: '1px solid #d1d5db',
                      background: '#f9fafb',
                      color: '#111827',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Calculator size={17} color="#ea8c1e" />
                    <span>Accountant</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '11px', color: '#6b7280', marginTop: '28px', lineHeight: 1.6 }}>
          <div>
            By Continuing you Agree to our{' '}
            <span style={{ color: '#2563eb' }}>Terms &amp; Conditions</span>,{' '}
            <span style={{ color: '#2563eb' }}>Privacy Policy</span>, and{' '}
            <span style={{ color: '#2563eb' }}>Cookies Policy</span>.
          </div>
          <div style={{ marginTop: '4px' }}>
            &copy; 2026 {businessName}. All rights reserved.{' '}
            <strong style={{ color: '#374151' }}>Terms &amp; Conditions</strong>{' '}
            <strong style={{ color: '#374151' }}>Privacy Policy</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
