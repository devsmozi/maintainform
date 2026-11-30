import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ClipboardList,
  GraduationCap,
  Printer,
  Search,
  Wrench,
  XCircle
} from 'lucide-react';

export default function HodDashboard({
  currentUser,
  tickets,
  onOpenTicket,
  onOpenPrint
}) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const deptTickets = useMemo(() => {
    return tickets.filter((t) => t.department === currentUser.department);
  }, [tickets, currentUser.department]);

  const pendingReview = useMemo(() => {
    return deptTickets.filter((t) => t.status === 'Submitted to HOD');
  }, [deptTickets]);

  const counts = useMemo(() => {
    return {
      total: deptTickets.length,
      pending: pendingReview.length,
      principal: deptTickets.filter((t) => t.status === 'HOD Approved - Sent to Principal').length,
      facility: deptTickets.filter(
        (t) =>
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility' ||
          t.status === 'Work in Progress'
      ).length,
      resolved: deptTickets.filter((t) => t.status === 'Resolved').length,
      rejected: deptTickets.filter((t) => String(t.status || '').startsWith('Rejected')).length
    };
  }, [deptTickets, pendingReview.length]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deptTickets.filter((t) => {
      let match = true;
      if (filterMode === 'PENDING') match = t.status === 'Submitted to HOD';
      else if (filterMode === 'PRINCIPAL') match = t.status === 'HOD Approved - Sent to Principal';
      else if (filterMode === 'FACILITY')
        match =
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility' ||
          t.status === 'Work in Progress';
      else if (filterMode === 'RESOLVED') match = t.status === 'Resolved';
      else if (filterMode === 'REJECTED') match = String(t.status || '').startsWith('Rejected');

      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.items?.some(
          (it) => it.particulars.toLowerCase().includes(q) || it.location.toLowerCase().includes(q)
        );

      return match && matchQuery;
    });
  }, [deptTickets, filterMode, searchQuery]);

  const statCards = [
    { key: 'ALL', label: 'Department Total', value: counts.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'PENDING', label: 'Awaiting HOD Review', value: counts.pending, color: '#b45309', Icon: Clock },
    { key: 'PRINCIPAL', label: 'At Principal Office', value: counts.principal, color: '#6d28d9', Icon: GraduationCap },
    { key: 'FACILITY', label: 'With Facility Team', value: counts.facility, color: '#0369a1', Icon: Wrench },
    { key: 'RESOLVED', label: 'Department Resolved', value: counts.resolved, color: '#15803d', Icon: CheckCircle2 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Banner */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#6d28d9', letterSpacing: '0.04em' }}>
            DEPARTMENT HEAD REVIEW DESK
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
            {currentUser.department}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Approve and route staff requisitions to Facility Supervisor or Principal, or decline with optional reason.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 12,
            background: pendingReview.length > 0 ? 'rgba(180, 83, 9, 0.1)' : '#f8fafc',
            border: `1px solid ${pendingReview.length > 0 ? 'rgba(180, 83, 9, 0.25)' : 'var(--line)'}`,
            fontSize: 12.5,
            fontWeight: 700,
            color: pendingReview.length > 0 ? '#b45309' : 'var(--muted)'
          }}
          className="tabular-nums"
        >
          <Building2 size={15} aria-hidden="true" />
          {pendingReview.length} Pending Review
        </div>
      </div>

      {/* 5 Interactive Stat Filter Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
        {statCards.map((st) => {
          const IconComp = st.Icon;
          const active = filterMode === st.key;
          return (
            <button
              key={st.key}
              type="button"
              className={`card stat ${active ? 'active-filter' : ''}`}
              aria-pressed={active}
              onClick={() => setFilterMode(st.key)}
              style={{ '--stat-color': st.color }}
            >
              <div className="stat-icon" aria-hidden="true">
                <IconComp size={18} />
              </div>
              <h3 className="tabular-nums">{st.value}</h3>
              <p>{st.label}</p>
            </button>
          );
        })}
      </div>

      {/* Pending Action Queue */}
      {pendingReview.length > 0 && (
        <div
          className="card"
          style={{
            border: '1.5px solid rgba(109, 40, 217, 0.28)',
            background: '#faf5ff'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Awaiting Your Review ({pendingReview.length})
            </h3>
            <span style={{ fontSize: 12, color: '#6d28d9', fontWeight: 700 }}>
              Approve &amp; Route or Reject
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {pendingReview.map((t) => (
              <div
                key={t.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--line)',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)' }}>
                      {t.id}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: t.priority === 'Urgency' ? '#dc2626' : t.priority === 'Priority' ? '#b45309' : '#0369a1'
                      }}
                    >
                      {t.priority}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>
                    {t.items?.[0]?.particulars}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>
                    {t.items?.[0]?.issue} · {t.items?.[0]?.location}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }} className="tabular-nums">
                    Raised by <strong>{t.requesterName}</strong> ({t.requesterId}) · {t.date}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn small secondary"
                    onClick={() => onOpenPrint(t)}
                    aria-label={`Print official slip for ${t.id}`}
                  >
                    <Printer size={13} aria-hidden="true" />
                    Slip
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => onOpenTicket(t)}
                  >
                    Review &amp; Decide
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Department Cases Monitor Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Department Requisition Monitor
            </h3>
            {counts.rejected > 0 && (
              <button
                type="button"
                onClick={() => setFilterMode(filterMode === 'REJECTED' ? 'ALL' : 'REJECTED')}
                style={{
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                  background: filterMode === 'REJECTED' ? 'rgba(220, 38, 38, 0.12)' : '#ffffff',
                  color: '#dc2626',
                  fontSize: 11,
                  fontWeight: 700,
                  borderRadius: 8,
                  padding: '4px 9px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
                className="tabular-nums"
              >
                <XCircle size={12} aria-hidden="true" />
                Rejected ({counts.rejected})
              </button>
            )}
          </div>

          <div style={{ position: 'relative', width: 250 }}>
            <input
              type="text"
              className="input"
              aria-label="Search department requisitions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 32, fontSize: 12, paddingTop: 7, paddingBottom: 7 }}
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

        {filteredTickets.length === 0 ? (
          <div className="empty">No department requisitions match the selected criteria.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TICKET</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>REQUESTER</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PARTICULARS &amp; LOCATION</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>STATUS</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DATE</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                        {t.id}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.priority}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.requesterName}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{t.requesterId}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.items?.[0]?.particulars}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.items?.[0]?.location}</div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                      {t.date}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn small secondary"
                          onClick={() => onOpenTicket(t)}
                        >
                          {t.status === 'Submitted to HOD' ? 'Decide' : 'View'}
                        </button>
                        <button
                          type="button"
                          className="btn small secondary"
                          onClick={() => onOpenPrint(t)}
                          aria-label={`Print official slip for ${t.id}`}
                        >
                          <Printer size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
