import React from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  LogOut,
  PlusCircle,
  Settings,
  ShieldCheck,
  User,
  Wrench,
  Zap
} from 'lucide-react';
import { ROLES } from '../data/initialData';

export default function Sidebar({
  currentUser,
  activeSection,
  onSelectSection,
  onOpenNewRequest,
  onLogout,
  pendingCount,
  mobileOpen,
  onCloseMobile
}) {
  const roleMeta = ROLES[currentUser.role] || ROLES.STAFF;

  const getNavItems = () => {
    switch (currentUser.role) {
      case 'ADMIN':
        return [
          { id: 'ANALYTICS', label: 'Department Analytics', Icon: BarChart3 },
          { id: 'USERS', label: 'Users & Authorization', Icon: ShieldCheck },
          { id: 'TICKETS', label: 'All Requisitions', Icon: ClipboardList },
          { id: 'PROFILE', label: 'Profile & Settings', Icon: Settings }
        ];
      case 'PRINCIPAL':
        return [
          { id: 'OVERVIEW', label: 'Campus Analytics', Icon: BarChart3, badge: pendingCount },
          { id: 'NEW_ORDER', label: 'Raise Direct Order', Icon: Zap, action: onOpenNewRequest },
          { id: 'PROFILE', label: 'Profile & Settings', Icon: Settings }
        ];
      case 'HOD':
        return [
          { id: 'OVERVIEW', label: 'Department Queue', Icon: Building2, badge: pendingCount },
          { id: 'PROFILE', label: 'Profile & Settings', Icon: Settings }
        ];
      case 'FACILITY_SUPERVISOR':
        return [
          { id: 'OVERVIEW', label: 'Facility Work Queue', Icon: Wrench, badge: pendingCount },
          { id: 'PROFILE', label: 'Profile & Settings', Icon: Settings }
        ];
      case 'STAFF':
      default:
        return [
          { id: 'OVERVIEW', label: 'My Requisitions', Icon: ClipboardList },
          { id: 'NEW_REQUEST', label: 'Raise Requisition', Icon: PlusCircle, action: onOpenNewRequest },
          { id: 'PROFILE', label: 'Profile & Settings', Icon: Settings }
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

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="brand">
          <div className="logo" aria-hidden="true">
            <Building2 size={20} />
          </div>
          <div>
            <h1>Atria FacilityCare</h1>
            <span>AIT Bengaluru</span>
          </div>
        </div>

        {/* Navigation Links */}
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
                  if (item.action) {
                    item.action();
                  } else {
                    onSelectSection(item.id);
                  }
                  if (onCloseMobile) onCloseMobile();
                }}
              >
                <span className="icon" aria-hidden="true">
                  <IconComp size={16} />
                </span>
                <span style={{ flex: 1, fontSize: 13 }}>{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 6,
                      background: 'rgba(220, 38, 38, 0.12)',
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

        {/* Bottom Profile & Settings Card */}
        <div className="sidebar-profile">
          <div className="profile-card-top">
            <div
              className="profile-avatar-circle"
              style={{ background: roleMeta.badgeColor }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="profile-meta-text">
              <p className="profile-name-title">{currentUser.name}</p>
              <div className="profile-role-badge">{roleMeta.label}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }} className="mono">
                {currentUser.employeeId}
              </div>
            </div>
          </div>

          <div className="profile-btn-row">
            <button
              type="button"
              className="profile-pill-btn"
              onClick={() => {
                onSelectSection('PROFILE');
                if (onCloseMobile) onCloseMobile();
              }}
            >
              <User size={13} aria-hidden="true" />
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
