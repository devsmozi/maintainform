import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Play,
  Printer,
  Search,
  Wrench,
  X
} from 'lucide-react';
import ModalShell from '../components/ModalShell';

export default function FacilitySupervisorDashboard({
  tickets,
  onOpenTicket,
  onFacilityStatus,
  onOpenPrint
}) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAction, setQuickAction] = useState(null); // { ticket, targetStatus }
  const [technician, setTechnician] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const assignedTickets = useMemo(() => {
    return tickets.filter((t) =>
      [
        'HOD Approved - Sent to Facility',
        'Direct Request to Facility',
        'Work in Progress',
        'Resolved'
      ].includes(t.status)
    );
  }, [tickets]);

  const counts = useMemo(() => {
    return {
      total: assignedTickets.length,
      queued: assignedTickets.filter(
        (t) =>
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility'
      ).length,
      wip: assignedTickets.filter((t) => t.status === 'Work in Progress').length,
      resolved: assignedTickets.filter((t) => t.status === 'Resolved').length
    };
  }, [assignedTickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignedTickets.filter((t) => {
      let match = true;
      if (filterMode === 'QUEUED')
        match =
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility';
      else if (filterMode === 'WIP') match = t.status === 'Work in Progress';
      else if (filterMode === 'RESOLVED') match = t.status === 'Resolved';

      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.items?.some(
          (it) => it.particulars.toLowerCase().includes(q) || it.location.toLowerCase().includes(q)
        );

      return match && matchQuery;
    });
  }, [assignedTickets, filterMode, searchQuery]);

  const openQuickModal = (ticket, targetStatus) => {
    setActionError('');
    setTechnician(ticket.facilityAction?.assignedTechnician || '');
    setNotes('');
    setQuickAction({ ticket, targetStatus });
  };

  const handleConfirmQuickAction = async (e) => {
    e.preventDefault();
    if (!quickAction) return;
    setActionError('');
    setBusy(true);
    try {
      await onFacilityStatus(quickAction.ticket.id, {
        status: quickAction.targetStatus,
        ...(quickAction.targetStatus === 'Work in Progress'
          ? { assignedTechnician: technician.trim() }
          : { resolutionNotes: notes.trim() })
      });
      setQuickAction(null);
    } catch (err) {
      setActionError(err.message || 'Unable to update work status.');
    } finally {
      setBusy(false);
    }
  };

  const statCards = [
    { key: 'ALL', label: 'All Assigned Works', value: counts.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'QUEUED', label: 'Ready to Start', value: counts.queued, color: '#b45309', Icon: Clock },
    { key: 'WIP', label: 'Work in Progress', value: counts.wip, color: '#0369a1', Icon: Wrench },
    { key: 'RESOLVED', label: 'Completed & Resolved', value: counts.resolved, color: '#15803d', Icon: CheckCircle2 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Facility Queue Banner */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309', letterSpacing: '0.04em' }}>
            CAMPUS ESTATE &amp; FACILITY EXECUTION
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
            Facility Supervisor Work Queue
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Accept sanctioned orders into Work in Progress and mark them Resolved once service is verified.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 12,
            background: counts.queued > 0 ? 'rgba(180, 83, 9, 0.1)' : '#f8fafc',
            border: `1px solid ${counts.queued > 0 ? 'rgba(180, 83, 9, 0.25)' : 'var(--line)'}`,
            fontSize: 12.5,
            fontWeight: 700,
            color: counts.queued > 0 ? '#b45309' : 'var(--muted)'
          }}
          className="tabular-nums"
        >
          <Wrench size={15} aria-hidden="true" />
          {counts.queued} Ready · {counts.wip} Active
        </div>
      </div>

      {/* 4 Interactive Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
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

      {/* Works Ledger */}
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
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
            Dispatched Maintenance Orders ({filteredTickets.length})
          </h3>

          <div style={{ position: 'relative', width: 250 }}>
            <input
              type="text"
              className="input"
              aria-label="Search assigned facility works"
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
          <div className="empty">No facility work orders currently in this queue.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TICKET</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DEPARTMENT</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PARTICULARS &amp; LOCATION</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TECHNICIAN</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>STATUS</th>
                  <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => {
                  const isQueued =
                    t.status === 'HOD Approved - Sent to Facility' ||
                    t.status === 'Direct Request to Facility';
                  const isWip = t.status === 'Work in Progress';
                  return (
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
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {t.items?.[0]?.issue} · {t.items?.[0]?.location}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--muted)' }}>
                        {t.facilityAction?.assignedTechnician || 'Unassigned'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {isQueued && (
                            <button
                              type="button"
                              className="btn small"
                              onClick={() => openQuickModal(t, 'Work in Progress')}
                            >
                              <Play size={12} aria-hidden="true" />
                              Start Work
                            </button>
                          )}
                          {isWip && (
                            <button
                              type="button"
                              className="btn small green"
                              onClick={() => openQuickModal(t, 'Resolved')}
                            >
                              <Check size={12} aria-hidden="true" />
                              Mark Resolved
                            </button>
                          )}
                          <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                            Details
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

      {/* Quick Action Modal (replaces browser prompt) */}
      <AnimatePresence>
        {quickAction && (
          <ModalShell
            onClose={() => !busy && setQuickAction(null)}
            labelledBy="facility-quick-title"
            maxWidth={460}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309' }}>
                  {quickAction.ticket.id} · {quickAction.ticket.department}
                </div>
                <h3 id="facility-quick-title" style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>
                  {quickAction.targetStatus === 'Work in Progress'
                    ? 'Start Campus Maintenance Work'
                    : 'Confirm Work Resolution'}
                </h3>
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setQuickAction(null)}
                disabled={busy}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            {actionError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(220, 38, 38, 0.08)',
                  color: '#dc2626',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 14
                }}
              >
                {actionError}
              </div>
            )}

            <form onSubmit={handleConfirmQuickAction}>
              {quickAction.targetStatus === 'Work in Progress' ? (
                <div style={{ marginBottom: 18 }}>
                  <label htmlFor="quick-tech" className="form-label">
                    Assign Technician / Maintenance Crew (Optional)
                  </label>
                  <input
                    id="quick-tech"
                    type="text"
                    className="input"
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                  />
                </div>
              ) : (
                <div style={{ marginBottom: 18 }}>
                  <label htmlFor="quick-notes" className="form-label">
                    Completion &amp; Verification Notes (Optional)
                  </label>
                  <textarea
                    id="quick-notes"
                    className="input"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setQuickAction(null)}
                  disabled={busy}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${quickAction.targetStatus === 'Resolved' ? 'green' : ''}`}
                  disabled={busy}
                >
                  {busy
                    ? 'Updating...'
                    : quickAction.targetStatus === 'Work in Progress'
                    ? 'Confirm Work in Progress'
                    : 'Confirm Resolved'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </AnimatePresence>
    </div>
  );
}
