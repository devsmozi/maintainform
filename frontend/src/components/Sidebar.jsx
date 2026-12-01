import React from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  LogOut,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Wrench,
  Zap
} from 'lucide-react';
import { ROLES } from '../data/initialData';

export default function Sidebar({
  currentUser,
  settings,
  activeSection,
  onSelectSection,
  onLogout,
  pendingCount,
  mobileOpen,
  onCloseMobile
}) {
  const roleMeta = ROLES[currentUser.role] || ROLES.STAFF;

  // Navigation items stay strictly in Sidebar; Profile lives solely at the bottom of the Sidebar.
  const getNavItems = () => {
    switch (currentUser.role) {
      case 'ADMIN':
        return [
          { id: 'ANALYTICS', label: 'Analytics', Icon: BarChart3 },
          { id: 'USERS', label: 'Users & Roles', Icon: ShieldCheck },
          { id: 'TICKETS', label: 'Requisitions', Icon: ClipboardList },
          { id: 'SETTINGS', label: 'Project & UI Settings', Icon: SlidersHorizontal }
        ];
      case 'PRINCIPAL':
        return [
          { id: 'OVERVIEW', label: 'Campus Analytics', Icon: BarChart3, badge: pendingCount },
          { id: 'NEW_REQUEST', label: 'Direct Work Order', Icon: Zap }
        ];
      case 'HOD':
        return [
          { id: 'OVERVIEW', label: 'Department Queue', Icon: Building2, badge: pendingCount }
        ];
      case 'FACILITY_SUPERVISOR':
        return [
          { id: 'OVERVIEW', label: 'Facility Queue', Icon: Wrench, badge: pendingCount }
        ];
      case 'STAFF':
      default:
        return [
          { id: 'OVERVIEW', label: 'My Requisitions', Icon: ClipboardList },
          { id: 'NEW_REQUEST', label: 'Raise Requisition', Icon: PlusCircle }
        ];
    }
  };

  const navItems = getNavItems();
  const initials = (currentUser.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  return (
    <>
      {mobileOpen && (
        <div className="overlay-mobile" onClick={onCloseMobile} aria-hidden="true" />
      )}

      <aside className={`sidebar no-print ${mobileOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="brand">
          <div className="logo" aria-hidden="true">
            <Building2 size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {settings?.portalName || 'Atria FacilityCare'}
            </h1>
            <span>{settings?.campusTagline || 'AIT Bengaluru'}</span>
          </div>
        </div>

        {/* Single Source of Navigation */}
        <nav className="nav" aria-label="Primary Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            const IconComp = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                className={isActive ? 'active' : ''}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectSection(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
              >
                <span className="icon" aria-hidden="true">
                  <IconComp size={16} />
                </span>
                <span style={{ flex: 1, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 6,
                      background: 'rgba(220, 38, 38, 0.14)',
                      color: '#dc2626'
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Enhanced Bottom-Only Profile Section */}
        <div className="sidebar-profile">
          <div className="profile-card-top">
            <div
              className="profile-avatar-circle"
              style={{ background: roleMeta.badgeColor }}
            >
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={`${currentUser.name} profile`}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span aria-hidden="true">{initials}</span>
              )}
            </div>
            <div className="profile-meta-text">
              <p className="profile-name-title">{currentUser.name}</p>
              <div className="profile-role-badge">
                {roleMeta.label} · <span className="mono">{currentUser.employeeId}</span>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--muted)',
                  marginTop: 1,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {currentUser.department}
              </div>
            </div>
          </div>

          <div className="profile-btn-row">
            <button
              type="button"
              className={`profile-pill-btn ${activeSection === 'PROFILE' ? 'active' : ''}`}
              aria-current={activeSection === 'PROFILE' ? 'page' : undefined}
              onClick={() => {
                onSelectSection('PROFILE');
                if (onCloseMobile) onCloseMobile();
              }}
            >
              <UserCog size={13} aria-hidden="true" />
              Profile
            </button>
            <button
              type="button"
              className="profile-pill-btn"
              style={{ color: '#dc2626' }}
              onClick={onLogout}
            >
              <LogOut size={13} aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
