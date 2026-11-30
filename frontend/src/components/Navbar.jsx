import React, { useState, useMemo } from 'react';
import { Menu, Plus, Search, Zap } from 'lucide-react';
import { ROLES } from '../data/initialData';

export default function Navbar({
  currentUser,
  tickets = [],
  pageTitle,
  onToggleMobileMenu,
  onOpenNewRequest,
  onOpenTicket
}) {
  const [navSearch, setNavSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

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

  return (
    <header
      style={{
        background: '#ffffff',
        borderBottom: '1px solid var(--line)',
        padding: '12px 24px',
        position: 'sticky',
        top: 0,
        zIndex: 'var(--z-sticky)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            className="mobile-menu"
            onClick={onToggleMobileMenu}
            aria-label="Open Navigation Menu"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: 'var(--ink)' }}>
              {pageTitle}
            </h2>
            <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>
              {roleMeta.label} · {currentUser.department}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {tickets.length > 0 && (
            <div style={{ position: 'relative', width: 240 }}>
              <input
                type="text"
                className="input"
                aria-label="Search requisitions"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                style={{
                  padding: '8px 32px 8px 12px',
                  fontSize: 12,
                  borderRadius: 10,
                  background: '#f8fafc'
                }}
              />
              <Search
                size={14}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted)',
                  pointerEvents: 'none'
                }}
              />

              {searchFocused && navSearch.trim() && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: 320,
                    background: '#ffffff',
                    borderRadius: 14,
                    boxShadow: 'var(--shadow-md)',
                    border: '1px solid var(--line)',
                    padding: 6,
                    zIndex: 'var(--z-dropdown)',
                    maxHeight: 280,
                    overflowY: 'auto'
                  }}
                >
                  {searchResults.length === 0 ? (
                    <div style={{ padding: '12px', fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
                      No matching requisitions found
                    </div>
                  ) : (
                    searchResults.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (onOpenTicket) onOpenTicket(t);
                          setNavSearch('');
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 10,
                          border: 'none',
                          background: 'transparent',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8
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
          )}

          {(currentUser.role === 'STAFF' || currentUser.role === 'PRINCIPAL') && (
            <button
              type="button"
              className="btn small"
              onClick={onOpenNewRequest}
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              {currentUser.role === 'PRINCIPAL' ? (
                <>
                  <Zap size={14} aria-hidden="true" />
                  Direct Work Order
                </>
              ) : (
                <>
                  <Plus size={14} aria-hidden="true" />
                  Raise Requisition
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
