import React, { useState, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DEPARTMENTS } from '../data/initialData';

const EASE_OUT = [0.23, 1, 0.32, 1];

export default function AuthPage({ settings, onLoginSuccess, onRegisterStaff, onAdminPortalAccess }) {
  const departments = settings?.departments?.length ? settings.departments : DEPARTMENTS;
  const allowRegistration = settings?.allowStaffRegistration !== false;

  const [activeTab, setActiveTab] = useState('login');
  const logoClickRef = useRef({ count: 0, timer: null });

  const [loginEmpId, setLoginEmpId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [regEmpId, setRegEmpId] = useState('');
  const [regName, setRegName] = useState('');
  const [regDept, setRegDept] = useState(departments[0]);
  const [regMobile, setRegMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  const handleLogoClick = () => {
    const tracker = logoClickRef.current;
    tracker.count += 1;

    if (tracker.timer) {
      clearTimeout(tracker.timer);
    }

    if (tracker.count >= 2) {
      tracker.count = 0;
      tracker.timer = null;
      if (onAdminPortalAccess) {
        onAdminPortalAccess();
      }
      return;
    }

    tracker.timer = setTimeout(() => {
      tracker.count = 0;
      tracker.timer = null;
    }, 650);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      await onLoginSuccess(loginEmpId.trim(), loginPassword);
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    const trimmedId = regEmpId.trim().toUpperCase();
    if (!trimmedId || !regName.trim()) {
      setRegError('Employee ID and Full Name are required.');
      return;
    }
    if (regPassword.length < 4) {
      setRegError('Password must be at least 4 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onRegisterStaff({
        employeeId: trimmedId,
        name: regName.trim(),
        department: regDept,
        mobile: regMobile.trim(),
        password: regPassword
      });
      setRegSuccess(`Staff account for ${created.name} registered. Sign in with your credentials.`);
      setLoginEmpId(created.employeeId);
      setLoginPassword('');
      setRegEmpId('');
      setRegName('');
      setRegMobile('');
      setRegPassword('');
      setRegConfirmPassword('');
      setTimeout(() => {
        setActiveTab('login');
        setRegSuccess('');
      }, 1100);
    } catch (err) {
      setRegError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        background: 'var(--bg)'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          background: 'var(--surface)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--line)',
          padding: '34px 30px'
        }}
      >
        {/* Institutional Branding & Logo (2-click triggers Admin Portal) */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <button
            type="button"
            onClick={handleLogoClick}
            onDoubleClick={() => {
              if (onAdminPortalAccess) onAdminPortalAccess();
            }}
            aria-label="Atria Institute of Technology Logo"
            style={{
              width: 60,
              height: 60,
              margin: '0 auto 14px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--primary)',
              border: 'none',
              display: 'grid',
              placeItems: 'center',
              color: '#ffffff',
              boxShadow: '0 8px 20px rgba(55, 48, 163, 0.22)',
              userSelect: 'none',
              transition: 'transform 160ms var(--ease-out)'
            }}
          >
            <svg width="32" height="26" viewBox="0 0 64 48" fill="none" aria-hidden="true">
              <path d="M8 38L20 12L32 30L44 12L56 38H8Z" stroke="#ffffff" strokeWidth="3.2" fill="rgba(255,255,255,0.16)" />
              <path d="M22 38L32 22L42 38" stroke="#ffffff" strokeWidth="2.5" />
              <circle cx="32" cy="10" r="3.5" fill="#ffffff" />
            </svg>
          </button>

          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: 'var(--primary)',
              marginBottom: 4
            }}
          >
            {(settings?.institutionName || 'Atria Institute of Technology').toUpperCase()}
          </div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 800,
              margin: 0,
              color: 'var(--ink)'
            }}
          >
            {settings?.portalName || 'FacilityCare Portal'}
          </h1>
        </div>

        {/* Auth Tabs */}
        {allowRegistration && (
          <div
            role="tablist"
            aria-label="Authentication Options"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              background: 'var(--surface-subtle)',
              padding: 4,
              borderRadius: 'var(--radius-lg)',
              marginBottom: 22
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              onClick={() => {
                setActiveTab('login');
                setLoginError('');
              }}
              style={{
                border: 'none',
                padding: '9px 14px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: 13,
                background: activeTab === 'login' ? 'var(--surface)' : 'transparent',
                color: activeTab === 'login' ? 'var(--primary)' : 'var(--muted)',
                boxShadow: activeTab === 'login' ? 'var(--shadow-sm)' : 'none',
                transition: 'background-color 160ms ease, color 160ms ease'
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => {
                setActiveTab('register');
                setRegError('');
              }}
              style={{
                border: 'none',
                padding: '9px 14px',
                borderRadius: 'var(--radius-md)',
                fontWeight: 700,
                fontSize: 13,
                background: activeTab === 'register' ? 'var(--surface)' : 'transparent',
                color: activeTab === 'register' ? 'var(--primary)' : 'var(--muted)',
                boxShadow: activeTab === 'register' ? 'var(--shadow-sm)' : 'none',
                transition: 'background-color 160ms ease, color 160ms ease'
              }}
            >
              Staff Registration
            </button>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'login' || !allowRegistration ? (
            <motion.form
              key="login"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              onSubmit={handleLoginSubmit}
            >
              {loginError && (
                <div
                  role="alert"
                  aria-live="polite"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(220, 38, 38, 0.08)',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    color: '#dc2626',
                    fontSize: 12,
                    fontWeight: 600,
                    marginBottom: 16
                  }}
                >
                  {loginError}
                </div>
              )}

              <div style={{ marginBottom: 14 }}>
                <label htmlFor="login-emp-id" className="form-label">Employee ID</label>
                <input
                  id="login-emp-id"
                  type="text"
                  className="input mono"
                  value={loginEmpId}
                  onChange={(e) => setLoginEmpId(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label htmlFor="login-password" className="form-label">Password</label>
                <input
                  id="login-password"
                  type="password"
                  className="input"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn" style={{ width: '100%', padding: '11px' }} disabled={submitting}>
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="register"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              onSubmit={handleRegisterSubmit}
            >
              {regError && (
                <div
                  role="alert"
                  aria-live="polite"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(220, 38, 38, 0.08)',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    color: '#dc2626',
                    fontSize: 12,
                    fontWeight: 600,
                    marginBottom: 14
                  }}
                >
                  {regError}
                </div>
              )}
              {regSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(21, 128, 61, 0.08)',
                    border: '1px solid rgba(21, 128, 61, 0.25)',
                    color: '#15803d',
                    fontSize: 12,
                    fontWeight: 600,
                    marginBottom: 14
                  }}
                >
                  {regSuccess}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label htmlFor="reg-emp-id" className="form-label">Employee ID</label>
                  <input
                    id="reg-emp-id"
                    type="text"
                    className="input mono"
                    value={regEmpId}
                    onChange={(e) => setRegEmpId(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="reg-name" className="form-label">Full Name</label>
                  <input
                    id="reg-name"
                    type="text"
                    className="input"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label htmlFor="reg-dept" className="form-label">Department</label>
                <select
                  id="reg-dept"
                  className="input"
                  value={regDept}
                  onChange={(e) => setRegDept(e.target.value)}
                  required
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label htmlFor="reg-mobile" className="form-label">Mobile Number</label>
                <input
                  id="reg-mobile"
                  type="tel"
                  className="input"
                  value={regMobile}
                  onChange={(e) => setRegMobile(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
                <div>
                  <label htmlFor="reg-password" className="form-label">Password</label>
                  <input
                    id="reg-password"
                    type="password"
                    className="input"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="form-label">Confirm Password</label>
                  <input
                    id="reg-confirm"
                    type="password"
                    className="input"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn" style={{ width: '100%', padding: '11px' }} disabled={submitting}>
                {submitting ? 'Registering...' : 'Register Staff Account'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
