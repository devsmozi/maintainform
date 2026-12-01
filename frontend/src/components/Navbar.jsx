import React, { useState, useMemo } from 'react';
import { Bell, Menu, RefreshCw, Search } from 'lucide-react';
import { ROLES, getTicketAgeHours } from '../data/initialData';

export default function Navbar({
  currentUser,
  tickets = [],
  pageTitle,
  syncing = false,
  onRefreshData,
  onToggleMobileMenu,
  onOpenTicket
}) {
  const [navSearch, setNavSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const roleMeta = ROLES[currentUser.role] || ROLES.STAFF;

  const searchResults = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return [];
    return tickets
      .filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.refNo.toLowerCase().includes(q) ||
          t.department.toLowerCase().includes(q) ||
          t.items?.some((it) => it.particulars.toLowerCase().includes(q) || it.location.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [tickets, navSearch]);

  const actionableAlerts = useMemo(() => {
    if (currentUser.role === 'HOD') {
      return tickets
        .filter((t) => t.department === currentUser.department && t.status === 'Submitted to HOD')
        .map((t) => ({
          ticket: t,
          title: getTicketAgeHours(t) > 48 ? 'Pending >48h SLA Review' : 'Awaiting HOD Review'
        }));
    }
    if (currentUser.role === 'PRINCIPAL') {
      return tickets
        .filter((t) => t.status === 'HOD Approved - Sent to Principal')
        .map((t) => ({ ticket: t, title: 'Awaiting Principal Sanction' }));
    }
    if (currentUser.role === 'FACILITY_SUPERVISOR') {
      return tickets
        .filter(
          (t) =>
            t.status === 'HOD Approved - Sent to Facility' ||
            t.status === 'Direct Request to Facility'
        )
        .map((t) => ({ ticket: t, title: 'Dispatched Work Order' }));
    }
    if (currentUser.role === 'ACCOUNTS') {
      return tickets
        .filter((t) => t.status === 'Resolved' && !t.accountsAction?.verified)
        .map((t) => ({ ticket: t, title: 'Resolved Bill Pending Verification' }));
    }
    if (currentUser.role === 'ADMIN') {
      return tickets
        .filter(
          (t) =>
            t.status !== 'Resolved' &&
            !String(t.status || '').startsWith('Rejected') &&
            getTicketAgeHours(t) > 48
        )
        .map((t) => ({ ticket: t, title: `SLA Alert (${getTicketAgeHours(t)}h open)` }));
    }
    // STAFF: resolved awaiting verification or newly rejected
    return tickets
      .filter(
        (t) =>
          t.requesterId === currentUser.employeeId &&
          ((t.status === 'Resolved' && !t.verificationAction?.rating) ||
            String(t.status || '').startsWith('Rejected'))
      )
      .map((t) => ({
        ticket: t,
        title: t.status === 'Resolved' ? 'Confirm Satisfaction Sign-off' : t.status
      }));
  }, [tickets, currentUser]);

  return (
    <header className="app-navbar no-print">
      <div className="navbar-inner">
        <div className="navbar-left">
          <button
            type="button"
            className="mobile-menu navbar-btn-3d"
            onClick={onToggleMobileMenu}
            aria-label="Open Navigation Menu"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <div className="navbar-title-accent" aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <h2 className="navbar-title">{pageTitle}</h2>
            <div className="navbar-subtitle">
              {roleMeta.label} · {currentUser.department}
            </div>
          </div>
        </div>

        <div className="navbar-actions">
          <div className="navbar-search-wrap">
            <input
              type="text"
              className="input navbar-search-input"
              aria-label="Search requisitions"
              disabled={tickets.length === 0}
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              style={{ opacity: tickets.length === 0 ? 0.55 : 1 }}
            />
            <Search
              size={14}
              aria-hidden="true"
              className="navbar-search-icon"
            />

            {searchFocused && navSearch.trim() && (
              <div className="navbar-popover">
                {searchResults.length === 0 ? (
                  <div style={{ padding: '12px', fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
                    No matching requisitions found
                  </div>
                ) : (
                  searchResults.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="navbar-popover-item"
                      onClick={() => {
                        if (onOpenTicket) onOpenTicket(t);
                        setNavSearch('');
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--ink)' }}>
                          <span className="mono">{t.id}</span> · {t.items?.[0]?.particulars}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {t.department}
                        </div>
                      </div>
                      <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`} style={{ fontSize: 10 }}>
                        {t.status}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="navbar-btn-3d navbar-mobile-search-btn"
            aria-label="Toggle requisition search"
            aria-expanded={mobileSearchOpen}
            disabled={tickets.length === 0}
            onClick={() => setMobileSearchOpen((v) => !v)}
          >
            <Search size={14} aria-hidden="true" />
          </button>

          {onRefreshData && (
            <button
              type="button"
              className="navbar-btn-3d"
              onClick={onRefreshData}
              disabled={syncing}
              aria-label="Sync latest requisitions"
            >
              <RefreshCw
                size={14}
                aria-hidden="true"
                style={{
                  transform: syncing ? 'rotate(180deg)' : 'none',
                  transition: 'transform 260ms ease'
                }}
              />
            </button>
          )}

          {/* Functional Role Action Notifications Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="navbar-btn-3d"
              aria-label={`Action queue notifications (${actionableAlerts.length})`}
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((v) => !v)}
            >
              <Bell size={14} aria-hidden="true" />
              {actionableAlerts.length > 0 && (
                <span className="navbar-notif-count tabular-nums">
                  {actionableAlerts.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="navbar-popover">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px 8px',
                    borderBottom: '1px solid var(--line)',
                    marginBottom: 6
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink)' }}>
                    Action Queue ({actionableAlerts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    style={{ border: 'none', background: 'transparent', fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}
                  >
                    Close
                  </button>
                </div>

                {actionableAlerts.length === 0 ? (
                  <div style={{ padding: '14px 8px', textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
                    No pending actions for your role right now.
                  </div>
                ) : (
                  actionableAlerts.slice(0, 8).map((item) => (
                    <button
                      key={item.ticket.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        if (onOpenTicket) onOpenTicket(item.ticket);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--ink)',
                        marginBottom: 2
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                        <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)' }}>
                          {item.ticket.id}
                        </span>
                        <span style={{ fontWeight: 700, color: '#b45309' }}>{item.title}</span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>
                        {item.ticket.items?.[0]?.particulars}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {item.ticket.department}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileSearchOpen && tickets.length > 0 && (
        <div className="navbar-mobile-search-bar">
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="input navbar-search-input"
              aria-label="Search requisitions on mobile"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              autoFocus
            />
            <Search size={14} aria-hidden="true" className="navbar-search-icon" />

            {navSearch.trim() && (
              <div className="navbar-popover" style={{ left: 0, right: 0, width: '100%' }}>
                {searchResults.length === 0 ? (
                  <div style={{ padding: '12px', fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
                    No matching requisitions found
                  </div>
                ) : (
                  searchResults.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="navbar-popover-item"
                      onClick={() => {
                        if (onOpenTicket) onOpenTicket(t);
                        setNavSearch('');
                        setMobileSearchOpen(false);
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--ink)' }}>
                          <span className="mono">{t.id}</span> · {t.items?.[0]?.particulars}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {t.department}
                        </div>
                      </div>
                      <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`} style={{ fontSize: 10 }}>
                        {t.status}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
