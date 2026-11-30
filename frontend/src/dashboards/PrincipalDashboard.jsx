import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Printer,
  Search,
  Wrench,
  Zap
} from 'lucide-react';
import { DEPARTMENTS } from '../data/initialData';

export default function PrincipalDashboard({
  tickets,
  onOpenNewRequest,
  onOpenTicket,
  onOpenPrint
}) {
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const awaitingPrincipal = useMemo(() => {
    return tickets.filter((t) => t.status === 'HOD Approved - Sent to Principal');
  }, [tickets]);

  const stats = useMemo(() => {
    const total = tickets.length;
    const hodPending = tickets.filter((t) => t.status === 'Submitted to HOD').length;
    const facilityQueue = tickets.filter(
      (t) =>
        t.status === 'HOD Approved - Sent to Facility' ||
        t.status === 'Direct Request to Facility'
    ).length;
    const wip = tickets.filter((t) => t.status === 'Work in Progress').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, hodPending, facilityQueue, wip, resolved, resolutionRate };
  }, [tickets]);

  const deptAnalytics = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const deptTickets = tickets.filter((t) => t.department === dept);
      const resolved = deptTickets.filter((t) => t.status === 'Resolved').length;
      const active = deptTickets.filter(
        (t) => t.status !== 'Resolved' && !String(t.status || '').startsWith('Rejected')
      ).length;
      return {
        dept,
        shortName: dept
          .replace('Engineering', 'Engg.')
          .replace('Artificial Intelligence & Machine Learning', 'AI & ML')
          .replace('Master of Business Administration (MBA)', 'MBA')
          .replace('Master of Computer Applications (MCA)', 'MCA')
          .replace('Administration & Central Library', 'Admin & Library')
          .replace('Campus Hostel & Estate Maintenance', 'Hostel & Estate'),
        total: deptTickets.length,
        resolved,
        active
      };
    }).sort((a, b) => b.total - a.total);
  }, [tickets]);

  const maxDeptCount = Math.max(1, ...deptAnalytics.map((d) => d.total));

  const priorityCounts = useMemo(
    () => ({
      Urgency: tickets.filter((t) => t.priority === 'Urgency').length,
      Priority: tickets.filter((t) => t.priority === 'Priority').length,
      Normal: tickets.filter((t) => t.priority === 'Normal').length
    }),
    [tickets]
  );

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchDept = selectedDept === 'ALL' || t.department === selectedDept;
      const matchPriority = selectedPriority === 'ALL' || t.priority === selectedPriority;
      let matchStatus = true;
      if (selectedStatus === 'PRINCIPAL') matchStatus = t.status === 'HOD Approved - Sent to Principal';
      else if (selectedStatus === 'FACILITY')
        matchStatus =
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility' ||
          t.status === 'Work in Progress';
      else if (selectedStatus === 'RESOLVED') matchStatus = t.status === 'Resolved';
      else if (selectedStatus === 'HOD') matchStatus = t.status === 'Submitted to HOD';

      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.items?.some((it) => it.particulars.toLowerCase().includes(q));

      return matchDept && matchPriority && matchStatus && matchQuery;
    });
  }, [tickets, selectedDept, selectedPriority, selectedStatus, searchQuery]);

  const statCards = [
    { key: 'ALL', label: 'All Campus Requisitions', value: stats.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'PRINCIPAL', label: 'Awaiting Principal Sanction', value: awaitingPrincipal.length, color: '#6d28d9', Icon: GraduationCap },
    { key: 'FACILITY', label: 'With Facility Execution', value: stats.facilityQueue + stats.wip, color: '#b45309', Icon: Wrench },
    { key: 'RESOLVED', label: `Resolved (${stats.resolutionRate}%)`, value: stats.resolved, color: '#15803d', Icon: CheckCircle2 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Executive Header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.04em' }}>
            OFFICE OF THE PRINCIPAL · AIT BENGALURU
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
            Campus Maintenance Analytics &amp; Direct Orders
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Monitor all academic departments through interactive charts, sanction escalated requests, or issue direct facility orders.
          </p>
        </div>

        <button type="button" className="btn" onClick={onOpenNewRequest}>
          <Zap size={15} aria-hidden="true" />
          Raise Direct Facility Order
        </button>
      </div>

      {/* KPI Stat Filter Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
        {statCards.map((st) => {
          const IconComp = st.Icon;
          const active = selectedStatus === st.key;
          return (
            <button
              key={st.key}
              type="button"
              className={`card stat ${active ? 'active-filter' : ''}`}
              aria-pressed={active}
              onClick={() => setSelectedStatus(st.key)}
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

      {/* Pending Executive Sanctions Queue */}
      {awaitingPrincipal.length > 0 && (
        <div
          className="card"
          style={{
            border: '1.5px solid rgba(55, 48, 163, 0.25)',
            background: '#eef2ff'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Awaiting Executive Sanction ({awaitingPrincipal.length})
            </h3>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
              Forwarded by Department HOD
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {awaitingPrincipal.map((t) => (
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
                  gap: 10
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)' }}>
                      {t.id}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#6d28d9' }}>{t.priority}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 4, color: 'var(--ink)' }}>
                    {t.items?.[0]?.particulars}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    {t.department} · {t.items?.[0]?.location}
                  </div>
                  {t.hodAction?.remarks && (
                    <div style={{ fontSize: 11.5, color: '#475569', marginTop: 6 }}>
                      HOD Note: {t.hodAction.remarks}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn small secondary" onClick={() => onOpenPrint(t)} aria-label={`Print ${t.id}`}>
                    <Printer size={13} aria-hidden="true" />
                  </button>
                  <button type="button" className="btn small" onClick={() => onOpenTicket(t)}>
                    Review &amp; Sanction
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row: Department Load Bar Chart + Pipeline & Urgency Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        {/* Departmental Load Chart */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                Departmental Workload Chart
              </h3>
            </div>
            {selectedDept !== 'ALL' && (
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setSelectedDept('ALL')}
              >
                Clear Filter
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {deptAnalytics.map((d) => {
              const totalPct = Math.round((d.total / maxDeptCount) * 100);
              const resolvedPct = d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0;
              const isSelected = selectedDept === d.dept;
              return (
                <button
                  key={d.dept}
                  type="button"
                  onClick={() => setSelectedDept(isSelected ? 'ALL' : d.dept)}
                  aria-pressed={isSelected}
                  style={{
                    textAlign: 'left',
                    width: '100%',
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'transparent'}`,
                    background: isSelected ? 'var(--primary-soft)' : 'transparent',
                    borderRadius: 10,
                    padding: '6px 8px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{d.shortName}</span>
                    <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--muted)' }}>
                      {d.resolved}/{d.total} resolved
                    </span>
                  </div>
                  <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${d.total > 0 ? Math.max(6, totalPct) : 0}%`,
                        height: '100%',
                        background: 'var(--primary)',
                        borderRadius: 999,
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${resolvedPct}%`,
                          height: '100%',
                          background: '#15803d'
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Institutional Pipeline & Urgency Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
          <div>
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Institutional Resolution Pipeline
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {[
                { label: 'At HOD Review', val: stats.hodPending, filter: 'HOD', color: '#b45309' },
                { label: 'At Principal Desk', val: awaitingPrincipal.length, filter: 'PRINCIPAL', color: '#6d28d9' },
                { label: 'Facility Queue & WIP', val: stats.facilityQueue + stats.wip, filter: 'FACILITY', color: '#0369a1' },
                { label: 'Resolved Orders', val: stats.resolved, filter: 'RESOLVED', color: '#15803d' }
              ].map((stage) => (
                <button
                  key={stage.filter}
                  type="button"
                  onClick={() => setSelectedStatus(selectedStatus === stage.filter ? 'ALL' : stage.filter)}
                  aria-pressed={selectedStatus === stage.filter}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 12,
                    border: `1px solid ${selectedStatus === stage.filter ? stage.color : 'var(--line)'}`,
                    background: '#f8fafc'
                  }}
                >
                  <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: stage.color }}>
                    {stage.val}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginTop: 2 }}>
                    {stage.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 800, color: 'var(--ink)' }}>
              Urgency Classification Filter
            </h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { key: 'Urgency', color: '#dc2626' },
                { key: 'Priority', color: '#b45309' },
                { key: 'Normal', color: '#0369a1' }
              ].map((p) => {
                const active = selectedPriority === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedPriority(active ? 'ALL' : p.key)}
                    className="tabular-nums"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: `1.5px solid ${active ? p.color : 'var(--line)'}`,
                      background: active ? p.color : '#ffffff',
                      color: active ? '#ffffff' : p.color,
                      fontWeight: 700,
                      fontSize: 12
                    }}
                  >
                    {p.key}: {priorityCounts[p.key]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* All-Campus Ledger */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={16} style={{ color: 'var(--muted)' }} aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              All-Campus Requisition Ledger ({filteredTickets.length})
            </h3>
          </div>

          <div style={{ position: 'relative', width: 260 }}>
            <input
              type="text"
              className="input"
              aria-label="Search campus requisitions"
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
          <div className="empty">No campus requisitions match the active chart or status filter.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TICKET</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DEPARTMENT</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PARTICULARS</th>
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
                    <td style={{ padding: '12px 16px', fontSize: 12, fontWeight: 600 }}>
                      {t.department}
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
                        <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                          {t.status === 'HOD Approved - Sent to Principal' ? 'Sanction' : 'Track'}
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
