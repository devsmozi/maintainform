import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Plus,
  Printer,
  Search,
  Wrench,
  XCircle
} from 'lucide-react';

export default function StaffDashboard({
  currentUser,
  tickets,
  onOpenNewRequest,
  onOpenTicket,
  onOpenPrint
}) {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const myTickets = useMemo(() => {
    return tickets.filter((t) => t.requesterId === currentUser.employeeId);
  }, [tickets, currentUser.employeeId]);

  const counts = useMemo(() => {
    const total = myTickets.length;
    const pendingHod = myTickets.filter((t) => t.status === 'Submitted to HOD').length;
    const active = myTickets.filter((t) =>
      [
        'HOD Approved - Sent to Principal',
        'HOD Approved - Sent to Facility',
        'Direct Request to Facility',
        'Work in Progress'
      ].includes(t.status)
    ).length;
    const resolved = myTickets.filter((t) => t.status === 'Resolved').length;
    const rejected = myTickets.filter((t) => String(t.status || '').startsWith('Rejected')).length;
    return { total, pendingHod, active, resolved, rejected };
  }, [myTickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myTickets.filter((t) => {
      let matchStatus = true;
      if (filterStatus === 'PENDING_HOD') matchStatus = t.status === 'Submitted to HOD';
      else if (filterStatus === 'ACTIVE')
        matchStatus = [
          'HOD Approved - Sent to Principal',
          'HOD Approved - Sent to Facility',
          'Direct Request to Facility',
          'Work in Progress'
        ].includes(t.status);
      else if (filterStatus === 'RESOLVED') matchStatus = t.status === 'Resolved';
      else if (filterStatus === 'REJECTED') matchStatus = String(t.status || '').startsWith('Rejected');

      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.refNo.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.items?.some(
          (it) =>
            it.particulars.toLowerCase().includes(q) ||
            it.issue.toLowerCase().includes(q) ||
            it.location.toLowerCase().includes(q)
        );

      return matchStatus && matchQuery;
    });
  }, [myTickets, filterStatus, searchQuery]);

  const statCards = [
    { key: 'ALL', label: 'All My Requisitions', value: counts.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'PENDING_HOD', label: 'Pending HOD Review', value: counts.pendingHod, color: '#b45309', Icon: Clock },
    { key: 'ACTIVE', label: 'Approved & In Facility', value: counts.active, color: '#0369a1', Icon: Wrench },
    { key: 'RESOLVED', label: 'Resolved Cases', value: counts.resolved, color: '#15803d', Icon: CheckCircle2 }
  ];

  const filterTabs = [
    { id: 'ALL', label: `All (${counts.total})` },
    { id: 'PENDING_HOD', label: `At HOD (${counts.pendingHod})` },
    { id: 'ACTIVE', label: `In Progress (${counts.active})` },
    { id: 'RESOLVED', label: `Resolved (${counts.resolved})` },
    { id: 'REJECTED', label: `Rejected (${counts.rejected})` }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.04em' }}>
            STAFF REQUISITION WORKSPACE
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
            {currentUser.department}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Submit maintenance requisitions with official form preview and track departmental routing.
          </p>
        </div>

        <button type="button" className="btn" onClick={onOpenNewRequest}>
          <Plus size={16} aria-hidden="true" />
          Raise Maintenance Requisition
        </button>
      </div>

      {/* 4 Interactive Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {statCards.map((st) => {
          const IconComp = st.Icon;
          const isActive = filterStatus === st.key;
          return (
            <button
              key={st.key}
              type="button"
              className={`card stat ${isActive ? 'active-filter' : ''}`}
              aria-pressed={isActive}
              onClick={() => setFilterStatus(st.key)}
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

      {/* Filter Bar & Requisitions Table */}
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
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {filterTabs.map((tab) => {
              const active = filterStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterStatus(tab.id)}
                  className="tabular-nums"
                  style={{
                    padding: '6px 12px',
                    borderRadius: 9,
                    border: `1px solid ${active ? 'var(--primary)' : 'var(--line)'}`,
                    background: active ? 'var(--primary-soft)' : '#ffffff',
                    color: active ? 'var(--primary)' : 'var(--muted)',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', width: 250 }}>
            <input
              type="text"
              className="input"
              aria-label="Filter my requisitions"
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
          <div className="empty">
            <FileText size={28} style={{ margin: '0 auto 10px', opacity: 0.45 }} aria-hidden="true" />
            <div>
              {myTickets.length === 0
                ? 'No maintenance requisitions submitted yet.'
                : 'No requisitions match the selected filter.'}
            </div>
            {myTickets.length === 0 && (
              <button
                type="button"
                className="btn small"
                onClick={onOpenNewRequest}
                style={{ marginTop: 12 }}
              >
                <Plus size={14} aria-hidden="true" />
                Create First Requisition
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TICKET / REF</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PARTICULARS &amp; LOCATION</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PRIORITY</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>WORKFLOW STATUS</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DATE</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => {
                  const isRejected = String(t.status || '').startsWith('Rejected');
                  return (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top' }}>
                        <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                          {t.id}
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                          {t.refNo}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top' }}>
                        <div style={{ fontWeight: 700, color: 'var(--ink)' }}>
                          {t.items?.[0]?.particulars}
                          {t.items?.length > 1 && (
                            <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600 }}>
                              {' '}
                              (+{t.items.length - 1} more)
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                          {t.items?.[0]?.location} · {t.category}
                        </div>
                        {isRejected && (t.hodAction?.remarks || t.principalAction?.remarks) && (
                          <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <XCircle size={12} aria-hidden="true" />
                            {t.principalAction?.remarks || t.hodAction?.remarks}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 6,
                            background:
                              t.priority === 'Urgency'
                                ? 'rgba(220, 38, 38, 0.1)'
                                : t.priority === 'Priority'
                                ? 'rgba(180, 83, 9, 0.1)'
                                : 'rgba(3, 105, 161, 0.1)',
                            color:
                              t.priority === 'Urgency'
                                ? '#dc2626'
                                : t.priority === 'Priority'
                                ? '#b45309'
                                : '#0369a1'
                          }}
                        >
                          {t.priority}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top' }}>
                        <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top', color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                        {t.date}
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'top', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn small secondary"
                            onClick={() => onOpenTicket(t)}
                          >
                            Track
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
