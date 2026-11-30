import React, { useState } from 'react';
import { ROLES } from '../data/initialData';

export default function ProfileSettingsView({ currentUser, onSaveProfile }) {
  const [name, setName] = useState(currentUser.name || '');
  const [mobile, setMobile] = useState(currentUser.mobile || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const roleMeta = ROLES[currentUser.role] || ROLES.STAFF;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Full Name is required.' });
      return;
    }

    if (newPassword && newPassword.length < 4) {
      setMessage({ type: 'error', text: 'New password must be at least 4 characters.' });
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        ...(newPassword ? { password: newPassword } : {})
      });
      setNewPassword('');
      setConfirmPassword('');
      setMessage({ type: 'success', text: 'Profile and account settings updated.' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid var(--line)' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: roleMeta.badgeColor,
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              fontSize: 18,
              fontWeight: 800
            }}
            aria-hidden="true"
          >
            {(currentUser.name || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--ink)' }}>
              {currentUser.name}
            </h2>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 3 }}>
              {roleMeta.label} · {currentUser.department} · <span className="mono">{currentUser.employeeId}</span>
            </div>
          </div>
        </div>

        {message && (
          <div
            role={message.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              marginBottom: 16,
              fontSize: 13,
              fontWeight: 600,
              background: message.type === 'error' ? 'rgba(220, 38, 38, 0.08)' : 'rgba(21, 128, 61, 0.08)',
              border: `1px solid ${message.type === 'error' ? 'rgba(220, 38, 38, 0.25)' : 'rgba(21, 128, 61, 0.25)'}`,
              color: message.type === 'error' ? '#dc2626' : '#15803d'
            }}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 16 }}>
            <div>
              <label htmlFor="prof-emp-id" className="form-label">Employee ID</label>
              <input
                id="prof-emp-id"
                type="text"
                className="input mono"
                value={currentUser.employeeId}
                readOnly
                style={{ background: '#f8fafc', color: 'var(--muted)' }}
              />
            </div>
            <div>
              <label htmlFor="prof-role" className="form-label">Assigned Role</label>
              <input
                id="prof-role"
                type="text"
                className="input"
                value={roleMeta.label}
                readOnly
                style={{ background: '#f8fafc', color: 'var(--muted)' }}
              />
            </div>
            <div>
              <label htmlFor="prof-name" className="form-label">Full Name</label>
              <input
                id="prof-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="prof-dept" className="form-label">Department</label>
              <input
                id="prof-dept"
                type="text"
                className="input"
                value={currentUser.department}
                readOnly
                style={{ background: '#f8fafc', color: 'var(--muted)' }}
              />
            </div>
            <div>
              <label htmlFor="prof-mobile" className="form-label">Mobile Number</label>
              <input
                id="prof-mobile"
                type="text"
                className="input"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="form-label">Institutional Email</label>
              <input
                id="prof-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {!currentUser.isDirectAdmin && (
            <div style={{ paddingTop: 16, marginTop: 8, borderTop: '1px solid var(--line)', marginBottom: 20 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800 }}>Security &amp; Password</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
                <div>
                  <label htmlFor="prof-pass" className="form-label">New Password</label>
                  <input
                    id="prof-pass"
                    type="password"
                    className="input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="prof-confirm" className="form-label">Confirm New Password</label>
                  <input
                    id="prof-confirm"
                    type="password"
                    className="input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
