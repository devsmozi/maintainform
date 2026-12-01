import React, { useMemo, useState } from 'react';
import {
  Building2,
  Clock,
  Mail,
  Phone,
  Search,
  Settings,
  ShieldAlert,
  Users
} from 'lucide-react';
import { ROLES } from '../data/initialData';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

function sanitizeMailto(email) {
  const clean = String(email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? `mailto:${clean}` : '';
}

function sanitizeAvatar(url) {
  const raw = String(url || '').trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(raw)) return raw;
  return '';
}

export default function CampusContactsSection({
  contactsData,
  currentUser,
  settings,
  onConfigureContacts
}) {
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const directory = useMemo(
    () => (Array.isArray(contactsData?.directory) ? contactsData.directory : []),
    [contactsData]
  );

  const support = contactsData?.supportContacts || settings?.supportContacts || {};

  const helplines = useMemo(() => {
    const entries = [
      {
        id: 'facility',
        title: support.facilityDeskName || 'Facility Maintenance Desk',
        phone: support.facilityDeskPhone,
        email: support.facilityDeskEmail,
        accent: '#0369a1'
      },
      {
        id: 'accounts',
        title: 'Accounts & Billing Desk',
        phone: support.accountsDeskPhone,
        email: support.accountsDeskEmail,
        accent: '#0f766e'
      },
      {
        id: 'principal',
        title: 'Principal Office',
        phone: support.principalOfficePhone,
        email: support.principalOfficeEmail,
        accent: '#6d28d9'
      },
      {
        id: 'emergency',
        title: 'Campus Emergency Line',
        phone: support.emergencyPhone,
        email: '',
        accent: '#dc2626'
      }
    ];

    return entries.filter((item) => String(item.phone || '').trim() || String(item.email || '').trim());
  }, [support]);

  const roleOptions = useMemo(() => {
    const present = new Set(directory.map((entry) => entry.role));
    return ['FACILITY_SUPERVISOR', 'HOD', 'PRINCIPAL', 'ACCOUNTS', 'ADMIN', 'STAFF'].filter((r) =>
      present.has(r)
    );
  }, [directory]);

  const filteredDirectory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return directory.filter((person) => {
      if (roleFilter === 'MY_DEPT' && person.department !== currentUser?.department) {
        return false;
      }
      if (roleFilter !== 'ALL' && roleFilter !== 'MY_DEPT' && person.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(person.name || '').toLowerCase().includes(q) ||
        String(person.employeeId || '').toLowerCase().includes(q) ||
        String(person.department || '').toLowerCase().includes(q) ||
        String(person.mobile || '').toLowerCase().includes(q) ||
        String(person.email || '').toLowerCase().includes(q) ||
        (ROLES[person.role]?.label || '').toLowerCase().includes(q)
      );
    });
  }, [directory, roleFilter, search, currentUser?.department]);

  return (
    <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-md)',
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0
            }}
            aria-hidden="true"
          >
            <Users size={18} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--ink)' }}>
              Campus Contacts &amp; Escalation Directory
            </h3>
            {support.campusHours && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  color: 'var(--muted)',
                  marginTop: 2
                }}
              >
                <Clock size={12} aria-hidden="true" />
                <span>{support.campusHours}</span>
              </div>
            )}
          </div>
        </div>

        {currentUser?.role === 'ADMIN' && onConfigureContacts && (
          <button type="button" className="btn small secondary" onClick={onConfigureContacts}>
            <Settings size={13} aria-hidden="true" />
            Configure Helplines
          </button>
        )}
      </div>

      {/* Configured Institutional Support Desks */}
      {helplines.length > 0 ? (
        <div className="contacts-helplines-grid">
          {helplines.map((desk) => {
            const telHref = sanitizeTel(desk.phone);
            const mailHref = sanitizeMailto(desk.email);
            return (
              <div
                key={desk.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--line)',
                  background: 'var(--surface-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  {desk.id === 'emergency' ? (
                    <ShieldAlert size={14} style={{ color: desk.accent, flexShrink: 0 }} aria-hidden="true" />
                  ) : (
                    <Building2 size={14} style={{ color: desk.accent, flexShrink: 0 }} aria-hidden="true" />
                  )}
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink)' }}>{desk.title}</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {telHref && (
                    <a href={telHref} className="btn small secondary" style={{ fontSize: 11.5 }}>
                      <Phone size={12} aria-hidden="true" />
                      <span className="tabular-nums">{desk.phone}</span>
                    </a>
                  )}
                  {mailHref && (
                    <a href={mailHref} className="btn small secondary" style={{ fontSize: 11.5 }}>
                      <Mail size={12} aria-hidden="true" />
                      <span>{desk.email}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        currentUser?.role === 'ADMIN' && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--line)',
              fontSize: 12.5,
              color: 'var(--muted)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <span>No campus desk phone numbers or emails configured yet.</span>
            {onConfigureContacts && (
              <button type="button" className="btn small secondary" onClick={onConfigureContacts}>
                Add Desk Contacts
              </button>
            )}
          </div>
        )
      )}

      {/* Filter Toolbar for Authorized Role Directory */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          paddingTop: 6,
          borderTop: '1px solid var(--line)'
        }}
      >
        <div className="toolbar-controls">
          <button
            type="button"
            aria-pressed={roleFilter === 'ALL'}
            onClick={() => setRoleFilter('ALL')}
            className="btn small secondary"
            style={
              roleFilter === 'ALL'
                ? { borderColor: 'var(--primary)', background: 'var(--primary-soft)', color: 'var(--primary)' }
                : undefined
            }
          >
            All ({directory.length})
          </button>
          {currentUser?.department && (
            <button
              type="button"
              aria-pressed={roleFilter === 'MY_DEPT'}
              onClick={() => setRoleFilter('MY_DEPT')}
              className="btn small secondary"
              style={
                roleFilter === 'MY_DEPT'
                  ? { borderColor: 'var(--primary)', background: 'var(--primary-soft)', color: 'var(--primary)' }
                  : undefined
              }
            >
              My Department
            </button>
          )}
          <select
            aria-label="Filter contacts by role"
            className="input toolbar-select"
            value={roleFilter === 'MY_DEPT' ? 'ALL' : roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All Key Roles</option>
            {roleOptions.map((rk) => (
              <option key={rk} value={rk}>
                {ROLES[rk]?.label || rk}
              </option>
            ))}
          </select>
        </div>

        <div className="search-field">
          <input
            type="text"
            className="input"
            aria-label="Search campus contacts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 32, fontSize: 12, paddingTop: 6, paddingBottom: 6 }}
          />
          <Search
            size={14}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--muted)',
              pointerEvents: 'none'
            }}
          />
        </div>
      </div>

      {/* Contact Directory Cards */}
      {filteredDirectory.length === 0 ? (
        <div className="empty" style={{ padding: '24px 12px' }}>
          No authorized campus contacts match the current filter.
        </div>
      ) : (
        <div className="contacts-directory-grid">
          {filteredDirectory.map((person) => {
            const roleMeta = ROLES[person.role] || ROLES.STAFF;
            const telHref = sanitizeTel(person.mobile);
            const mailHref = sanitizeMailto(person.email);
            const safeAvatar = sanitizeAvatar(person.avatarUrl);
            const isSameDept = person.department === currentUser?.department;

            return (
              <div
                key={person.employeeId}
                style={{
                  border: `1px solid ${isSameDept ? 'rgba(55, 48, 163, 0.28)' : 'var(--line)'}`,
                  background: isSameDept ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                  minWidth: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: roleMeta.badgeColor,
                      color: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 12,
                      fontWeight: 800,
                      flexShrink: 0,
                      overflow: 'hidden'
                    }}
                  >
                    {safeAvatar ? (
                      <img
                        src={safeAvatar}
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      (person.name || 'U').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: 13.5,
                        color: 'var(--ink)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {person.name}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: roleMeta.badgeColor }}>
                      {roleMeta.label} · <span className="mono">{person.employeeId}</span>
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: 'var(--muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {person.department}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {telHref ? (
                    <a href={telHref} className="btn small secondary" style={{ fontSize: 11.5 }}>
                      <Phone size={12} aria-hidden="true" />
                      <span className="tabular-nums">{person.mobile}</span>
                    </a>
                  ) : (
                    <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>No mobile listed</span>
                  )}

                  {mailHref && (
                    <a
                      href={mailHref}
                      className="btn small secondary"
                      style={{ fontSize: 11.5, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    >
                      <Mail size={12} aria-hidden="true" />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{person.email}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
