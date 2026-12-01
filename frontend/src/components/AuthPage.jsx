import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Building2, ExternalLink, KeyRound, X } from 'lucide-react';
import { DEPARTMENTS } from '../data/initialData';
import ModalShell from './ModalShell';

const EASE_OUT = [0.23, 1, 0.32, 1];

const CAMPUS_PHOTOS = [
  {
    src: '/assets/aistudio/images_d85f8572.jpg',
    caption: 'Academic Block — Main Entrance, Hebbal'
  },
  {
    src: '/assets/aistudio/images_452d1824.jpg',
    caption: 'Atria Institute of Technology — Hebbal Campus Aerial'
  },
  {
    src: '/assets/aistudio/images_4b1b9484.jpg',
    caption: 'Innovation & Engineering Faceted Wing'
  },
  {
    src: '/assets/aistudio/images_d5f9851d.jpg',
    caption: 'Campus Academic Blocks & Courtyard'
  }
];

const FLOATING_PETALS = [
  { id: 'p1', left: '14%', delay: 0, duration: 11, size: 16, drift: 26, rotate: 140, fill: '#fda4af' },
  { id: 'p2', left: '28%', delay: 2.2, duration: 13, size: 13, drift: -22, rotate: -120, fill: '#fecdd3' },
  { id: 'p3', left: '46%', delay: 4.5, duration: 12, size: 15, drift: 30, rotate: 160, fill: '#c7d2fe' },
  { id: 'p4', left: '64%', delay: 1.1, duration: 14, size: 14, drift: -28, rotate: -150, fill: '#fda4af' },
  { id: 'p5', left: '78%', delay: 3.4, duration: 11.5, size: 17, drift: 20, rotate: 130, fill: '#fbcfe8' },
  { id: 'p6', left: '88%', delay: 5.8, duration: 12.5, size: 12, drift: -24, rotate: -110, fill: '#a7f3d0' },
  { id: 'p7', left: '20%', delay: 6.4, duration: 13.5, size: 14, drift: 22, rotate: 170, fill: '#fed7aa' },
  { id: 'p8', left: '55%', delay: 7.5, duration: 11.8, size: 15, drift: -18, rotate: -140, fill: '#fda4af' }
];

function BlossomSvg({ idPrefix, petalA = '#fb7185', petalB = '#fda4af', center = '#fbbf24', size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`${idPrefix}-petal`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={petalB} />
          <stop offset="100%" stopColor={petalA} />
        </radialGradient>
      </defs>
      {/* Leaves */}
      <path d="M58 62 C36 74, 22 92, 24 108 C42 104, 54 88, 58 62 Z" fill="#10b981" opacity="0.82" />
      <path d="M62 62 C84 74, 98 92, 96 108 C78 104, 66 88, 62 62 Z" fill="#059669" opacity="0.78" />
      <path d="M56 58 C34 46, 18 52, 12 66 C28 72, 46 68, 56 58 Z" fill="#34d399" opacity="0.72" />
      {/* Outer 6 Petals */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 60 60)`}>
          <path
            d="M60 60 C46 36, 48 16, 60 12 C72 16, 74 36, 60 60 Z"
            fill={`url(#${idPrefix}-petal)`}
            opacity="0.92"
          />
        </g>
      ))}
      {/* Inner 6 Petals */}
      {[30, 90, 150, 210, 270, 330].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 60 60)`}>
          <path
            d="M60 60 C51 43, 52 28, 60 24 C68 28, 69 43, 60 60 Z"
            fill={petalB}
            opacity="0.95"
          />
        </g>
      ))}
      {/* Golden Center & Stamens */}
      <circle cx="60" cy="60" r="10.5" fill={center} />
      <circle cx="60" cy="60" r="5.5" fill="#d97706" opacity="0.55" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <circle
          key={deg}
          cx={60 + Math.cos((deg * Math.PI) / 180) * 13}
          cy={60 + Math.sin((deg * Math.PI) / 180) * 13}
          r="1.7"
          fill="#fef08a"
        />
      ))}
    </svg>
  );
}

function CornerFlowerCluster({ corner, reduceMotion }) {
  const configs = {
    'top-left': {
      pos: { top: -18, left: -18 },
      origin: 'top left',
      sway: [0, 3.5, 0],
      duration: 7.2,
      petalA: '#e11d48',
      petalB: '#fda4af',
      budRotate: 25
    },
    'top-right': {
      pos: { top: -16, right: -16 },
      origin: 'top right',
      sway: [0, -3.5, 0],
      duration: 8.1,
      petalA: '#6366f1',
      petalB: '#c7d2fe',
      budRotate: -32
    },
    'bottom-left': {
      pos: { bottom: -18, left: -18 },
      origin: 'bottom left',
      sway: [0, -3, 0],
      duration: 7.8,
      petalA: '#ec4899',
      petalB: '#fbcfe8',
      budRotate: 35
    },
    'bottom-right': {
      pos: { bottom: -18, right: -18 },
      origin: 'bottom right',
      sway: [0, 3.5, 0],
      duration: 6.9,
      petalA: '#e11d48',
      petalB: '#fecdd3',
      budRotate: -25
    }
  };
  const cfg = configs[corner];

  return (
    <motion.div
      aria-hidden="true"
      className="auth-floral-corner"
      animate={
        reduceMotion
          ? undefined
          : {
              rotate: cfg.sway,
              scale: [1, 1.035, 1]
            }
      }
      transition={
        reduceMotion
          ? undefined
          : {
              duration: cfg.duration,
              repeat: Infinity,
              ease: 'easeInOut'
            }
      }
      style={{
        position: 'absolute',
        ...cfg.pos,
        transformOrigin: cfg.origin,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.9
      }}
    >
      <div style={{ position: 'relative', width: 156, height: 156 }}>
        <div style={{ position: 'absolute', inset: 0 }}>
          <BlossomSvg
            idPrefix={`corner-${corner}-main`}
            petalA={cfg.petalA}
            petalB={cfg.petalB}
            size={136}
          />
        </div>
        <motion.div
          animate={reduceMotion ? undefined : { rotate: [cfg.budRotate, cfg.budRotate + 8, cfg.budRotate] }}
          transition={reduceMotion ? undefined : { duration: cfg.duration * 0.8, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            right: corner.includes('left') ? 6 : undefined,
            left: corner.includes('right') ? 6 : undefined,
            bottom: corner.includes('top') ? 10 : undefined,
            top: corner.includes('bottom') ? 10 : undefined
          }}
        >
          <BlossomSvg
            idPrefix={`corner-${corner}-bud`}
            petalA="#f43f5e"
            petalB="#ffe4e6"
            size={74}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

function FloralBackdrop() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0
      }}
    >
      {/* Four Animated Corner Flower Arrangements */}
      <CornerFlowerCluster corner="top-left" reduceMotion={reduceMotion} />
      <CornerFlowerCluster corner="top-right" reduceMotion={reduceMotion} />
      <CornerFlowerCluster corner="bottom-left" reduceMotion={reduceMotion} />
      <CornerFlowerCluster corner="bottom-right" reduceMotion={reduceMotion} />

      {/* Subtle Soft Rotating Background Blossoms */}
      <motion.div
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={reduceMotion ? undefined : { duration: 48, repeat: Infinity, ease: 'linear' }}
        style={{
          position: 'absolute',
          top: '18%',
          left: '12%',
          opacity: 0.22
        }}
      >
        <BlossomSvg idPrefix="bg-blossom-1" petalA="#fda4af" petalB="#fff1f2" size={92} />
      </motion.div>

      <motion.div
        animate={reduceMotion ? undefined : { rotate: -360 }}
        transition={reduceMotion ? undefined : { duration: 54, repeat: Infinity, ease: 'linear' }}
        style={{
          position: 'absolute',
          bottom: '20%',
          right: '10%',
          opacity: 0.2
        }}
      >
        <BlossomSvg idPrefix="bg-blossom-2" petalA="#a5b4fc" petalB="#eef2ff" size={104} />
      </motion.div>

      {/* Drifting Background Flower Petals */}
      {!reduceMotion &&
        FLOATING_PETALS.map((petal) => (
          <motion.div
            key={petal.id}
            initial={{ y: -40, x: 0, rotate: 0, opacity: 0 }}
            animate={{
              y: ['0vh', '108vh'],
              x: [0, petal.drift, -petal.drift * 0.5, petal.drift * 0.4],
              rotate: [0, petal.rotate],
              opacity: [0, 0.68, 0.68, 0]
            }}
            transition={{
              duration: petal.duration,
              delay: petal.delay,
              repeat: Infinity,
              ease: 'linear'
            }}
            style={{
              position: 'absolute',
              top: -20,
              left: petal.left,
              width: petal.size,
              height: petal.size
            }}
          >
            <svg width={petal.size} height={petal.size} viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2 C18 6, 20 14, 12 22 C4 14, 6 6, 12 2 Z"
                fill={petal.fill}
              />
            </svg>
          </motion.div>
        ))}
    </div>
  );
}

export default function AuthPage({ settings, onLoginSuccess, onRegisterStaff, onAdminPortalAccess }) {
  const departments = settings?.departments?.length ? settings.departments : DEPARTMENTS;
  const allowRegistration = settings?.allowStaffRegistration !== false;

  const [activeTab, setActiveTab] = useState('login');
  const [photoIdx, setPhotoIdx] = useState(0);
  const logoClickRef = useRef({ count: 0, timer: null });
  const [heroImgError, setHeroImgError] = useState(false);
  const [crestImgError, setCrestImgError] = useState(false);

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

  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [portalPin, setPortalPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setPhotoIdx((prev) => (prev + 1) % CAMPUS_PHOTOS.length);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  const triggerAdminPortal = async (pin) => {
    if (!onAdminPortalAccess) return;
    try {
      await onAdminPortalAccess(pin);
      setShowPinPrompt(false);
      setPortalPin('');
      setPinError('');
    } catch (err) {
      if (err?.requiresPin) {
        setShowPinPrompt(true);
        if (pin) setPinError(err.message || 'Incorrect Admin Portal PIN.');
      } else {
        setLoginError(err?.message || 'Admin Portal access unavailable.');
      }
    }
  };

  const handleLogoClick = () => {
    const tracker = logoClickRef.current;
    tracker.count += 1;

    if (tracker.timer) {
      clearTimeout(tracker.timer);
    }

    if (tracker.count >= 2) {
      tracker.count = 0;
      tracker.timer = null;
      triggerAdminPortal();
      return;
    }

    tracker.timer = setTimeout(() => {
      tracker.count = 0;
      tracker.timer = null;
    }, 650);
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinBusy(true);
    try {
      await triggerAdminPortal(portalPin.trim());
    } finally {
      setPinBusy(false);
    }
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

  const activePhoto = CAMPUS_PHOTOS[photoIdx] || CAMPUS_PHOTOS[0];

  return (
    <div className="auth-split-shell">
      {/* Left Real Hebbal Campus Photography Showcase */}
      <section className="auth-hero-pane" aria-label="Atria Institute of Technology Hebbal Campus">
        {!heroImgError ? (
          <AnimatePresence mode="sync" initial={false}>
            <motion.img
              key={activePhoto.src}
              src={activePhoto.src}
              alt={activePhoto.caption}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          </AnimatePresence>
        ) : (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #312e81 100%)'
            }}
          />
        )}

        {/* Light Bottom Scrim preserving full campus photo clarity */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 1,
            background:
              'linear-gradient(to top, rgba(9, 14, 28, 0.78) 0%, rgba(9, 14, 28, 0.18) 36%, rgba(9, 14, 28, 0) 100%)'
          }}
        />

        {/* Simple Classic Caption & Minimal Switcher */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            paddingTop: 14,
            borderTop: '1px solid rgba(255, 255, 255, 0.22)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 16,
            flexWrap: 'wrap',
            color: '#ffffff'
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', letterSpacing: '0.01em' }}>
              {settings?.institutionName || 'Atria Institute of Technology'} · ESTD. 2000
            </div>
            <h2
              style={{
                margin: '4px 0 0',
                fontSize: 18,
                lineHeight: 1.25,
                fontWeight: 700,
                color: '#ffffff'
              }}
            >
              {activePhoto.caption}
            </h2>
          </div>

          <div
            role="group"
            aria-label="Campus photo selector"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, paddingBottom: 4 }}
          >
            {CAMPUS_PHOTOS.map((cp, idx) => {
              const isSelected = photoIdx === idx;
              return (
                <button
                  key={cp.src}
                  type="button"
                  aria-label={`View ${cp.caption}`}
                  aria-pressed={isSelected}
                  onClick={() => setPhotoIdx(idx)}
                  style={{
                    width: isSelected ? 22 : 8,
                    height: 8,
                    borderRadius: 999,
                    border: 'none',
                    padding: 0,
                    background: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.45)',
                    transition: 'width 180ms ease, background-color 180ms ease'
                  }}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Authentication Card with Animated Floral Corners & Background */}
      <section className="auth-form-pane">
        <FloralBackdrop />

        <div className="auth-card">
          {/* Institutional Branding & Real Atria Emblem (2-click triggers Admin Portal) */}
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <button
              type="button"
              onClick={handleLogoClick}
              onDoubleClick={() => triggerAdminPortal()}
              aria-label="Atria Institute of Technology Logo"
              style={{
                width: 82,
                height: 82,
                margin: '0 auto 14px',
                borderRadius: 'var(--radius-lg)',
                background: '#ffffff',
                border: '1px solid var(--line)',
                padding: 6,
                display: 'grid',
                placeItems: 'center',
                boxShadow: 'var(--shadow-sm)',
                userSelect: 'none',
                overflow: 'hidden',
                transition: 'transform 160ms var(--ease-out)'
              }}
            >
              {!crestImgError ? (
                <img
                  src="/assets/aistudio/Atria_Logo_200_cwpE67n_f945ca79.png"
                  alt="Atria Institute of Technology ESTD. 2000"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestImgError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              ) : (
                <Building2 size={28} style={{ color: 'var(--primary)' }} aria-hidden="true" />
              )}
            </button>

            <div
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--primary)',
                marginBottom: 4
              }}
            >
              {settings?.institutionName || 'Atria Institute of Technology'}
            </div>
            <h1
              style={{
                fontSize: 22,
                fontWeight: 800,
                margin: 0,
                color: 'var(--ink)'
              }}
            >
              {settings?.portalName || 'Atria FacilityCare'}
            </h1>
            <a
              href="https://atriadigitalcampus.com/EDUApp"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                marginTop: 6,
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--muted)',
                textDecoration: 'none'
              }}
            >
              Atria Digital Campus (EDUApp)
              <ExternalLink size={11} aria-hidden="true" />
            </a>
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
                marginBottom: 20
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

                <div className="grid-2-col" style={{ marginBottom: 12 }}>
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

                <div className="grid-2-col" style={{ marginBottom: 18 }}>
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
      </section>

      {/* Admin Portal PIN Verification Modal (when configured in Admin Settings) */}
      <AnimatePresence>
        {showPinPrompt && (
          <ModalShell
            onClose={() => !pinBusy && setShowPinPrompt(false)}
            labelledBy="admin-pin-title"
            maxWidth={400}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                <h3 id="admin-pin-title" style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                  Admin Portal PIN Required
                </h3>
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setShowPinPrompt(false)}
                disabled={pinBusy}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            {pinError && (
              <div
                role="alert"
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(220, 38, 38, 0.1)',
                  color: 'var(--danger)',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 12
                }}
              >
                {pinError}
              </div>
            )}

            <form onSubmit={handlePinSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="admin-portal-pin-input" className="form-label">
                  Enter Administrator Security PIN
                </label>
                <input
                  id="admin-portal-pin-input"
                  type="password"
                  className="input mono"
                  value={portalPin}
                  onChange={(e) => setPortalPin(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setShowPinPrompt(false)}
                  disabled={pinBusy}
                >
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={pinBusy}>
                  {pinBusy ? 'Verifying...' : 'Open Admin Portal'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </AnimatePresence>
    </div>
  );
}
