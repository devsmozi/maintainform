import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileDown,
  Phone,
  Play,
  Plus,
  Search,
  Trash2,
  Wrench,
  X
} from 'lucide-react';
import { DEFAULT_TECHNICIANS, DEPARTMENTS, FACILITY_CATEGORIES } from '../data/initialData';
import ModalShell from '../components/ModalShell';
import AlertConfirmDialog from '../components/AlertConfirmDialog';
import CampusContactsSection from '../components/CampusContactsSection';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

export default function FacilitySupervisorDashboard({
  currentUser,
  settings,
  contactsData,
  tickets,
  schedules = [],
  onOpenTicket,
  onFacilityStatus,
  onDownloadPdf,
  onCreateSchedule,
  onTriggerSchedule,
  onDeleteSchedule
}) {
  const [viewMode, setViewMode] = useState('QUEUE'); // QUEUE | SCHEDULES
  const [filterMode, setFilterMode] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const technicians = settings?.technicians?.length ? settings.technicians : DEFAULT_TECHNICIANS;
  const activeDepartments = settings?.departments?.length ? settings.departments : DEPARTMENTS;
  const activeCategories = settings?.categories?.length ? settings.categories : FACILITY_CATEGORIES;

  const [quickAction, setQuickAction] = useState(null); // { ticket, targetStatus }
  const [technician, setTechnician] = useState(technicians[0] || '');
  const [approxCost, setApproxCost] = useState('');
  const [voucherNo, setVoucherNo] = useState('');
  const [voucherDate, setVoucherDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  // Preventive schedule form
  const [showSchedModal, setShowSchedModal] = useState(false);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedDept, setSchedDept] = useState(activeDepartments[0]);
  const [schedCat, setSchedCat] = useState(activeCategories[0]);
  const [schedLoc, setSchedLoc] = useState('');
  const [schedDays, setSchedDays] = useState('30');
  const [schedTech, setSchedTech] = useState(technicians[0] || '');
  const [schedSaving, setSchedSaving] = useState(false);
  const [triggeringId, setTriggeringId] = useState(null);
  const [deleteSchedTarget, setDeleteSchedTarget] = useState(null);
  const [deletingSched, setDeletingSched] = useState(false);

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
    setTechnician(ticket.facilityAction?.assignedTechnician || technicians[0] || '');
    setApproxCost(ticket.facilityAction?.approximateCost || '');
    setVoucherNo(ticket.facilityAction?.voucherNo || '');
    setVoucherDate(ticket.facilityAction?.voucherDate || new Date().toISOString().split('T')[0]);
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
          ? {
              assignedTechnician: technician.trim(),
              approximateCost: approxCost.trim()
            }
          : {
              approximateCost: approxCost.trim(),
              voucherNo: voucherNo.trim(),
              voucherDate: voucherDate.trim(),
              resolutionNotes: notes.trim()
            })
      });
      setQuickAction(null);
    } catch (err) {
      setActionError(err.message || 'Unable to update work status.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!onCreateSchedule || !schedTitle.trim() || !schedLoc.trim()) return;
    setSchedSaving(true);
    try {
      await onCreateSchedule({
        title: schedTitle.trim(),
        department: schedDept,
        category: schedCat,
        location: schedLoc.trim(),
        cadenceDays: parseInt(schedDays, 10) || 30,
        assignedTechnician: schedTech
      });
      setShowSchedModal(false);
      setSchedTitle('');
      setSchedLoc('');
      setSchedDays('30');
    } finally {
      setSchedSaving(false);
    }
  };

  const handleRunSchedule = async (id) => {
    if (!onTriggerSchedule) return;
    setTriggeringId(id);
    try {
      await onTriggerSchedule(id);
      setViewMode('QUEUE');
    } finally {
      setTriggeringId(null);
    }
  };

  const handleConfirmDeleteSchedule = async () => {
    if (!deleteSchedTarget || !onDeleteSchedule) return;
    setDeletingSched(true);
    try {
      await onDeleteSchedule(deleteSchedTarget.id);
      setDeleteSchedTarget(null);
    } finally {
      setDeletingSched(false);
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
      {/* View Switcher Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--radius-lg)',
            gap: 4
          }}
        >
          <button
            type="button"
            className={`btn small ${viewMode === 'QUEUE' ? '' : 'secondary'}`}
            style={viewMode === 'QUEUE' ? undefined : { border: 'none' }}
            onClick={() => setViewMode('QUEUE')}
          >
            <Wrench size={13} aria-hidden="true" />
            Work Orders Queue ({counts.total})
          </button>
          <button
            type="button"
            className={`btn small ${viewMode === 'SCHEDULES' ? '' : 'secondary'}`}
            style={viewMode === 'SCHEDULES' ? undefined : { border: 'none' }}
            onClick={() => setViewMode('SCHEDULES')}
          >
            <CalendarClock size={13} aria-hidden="true" />
            Preventive Schedules ({schedules.length})
          </button>
        </div>

        {viewMode === 'SCHEDULES' && onCreateSchedule && (
          <button type="button" className="btn small" onClick={() => setShowSchedModal(true)}>
            <Plus size={14} aria-hidden="true" />
            Add Preventive Schedule
          </button>
        )}
      </div>

      {viewMode === 'QUEUE' ? (
        <>
          <div className="grid-cards-kpi">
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

              <div className="search-field">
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
              <>
                <div className="desktop-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>TICKET</th>
                        <th>DEPARTMENT</th>
                        <th>PARTICULARS &amp; LOCATION</th>
                        <th>TECHNICIAN &amp; COST</th>
                        <th>STATUS</th>
                        <th style={{ textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTickets.map((t) => {
                        const isQueued =
                          t.status === 'HOD Approved - Sent to Facility' ||
                          t.status === 'Direct Request to Facility';
                        const isWip = t.status === 'Work in Progress';
                        return (
                          <tr key={t.id}>
                            <td>
                              <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                                {t.id}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.priority}</div>
                            </td>
                            <td style={{ fontSize: 12 }}>
                              <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.department}</div>
                              <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                                <span>{t.requesterName}</span>
                                {sanitizeTel(t.requesterMobile) && (
                                  <a
                                    href={sanitizeTel(t.requesterMobile)}
                                    className="mono"
                                    style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                  >
                                    <Phone size={11} aria-hidden="true" />
                                    {t.requesterMobile}
                                  </a>
                                )}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.items?.[0]?.particulars}</div>
                              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                                {t.items?.[0]?.issue} · {t.items?.[0]?.location}
                              </div>
                            </td>
                            <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                              <div>{t.facilityAction?.assignedTechnician || 'Unassigned'}</div>
                              {t.facilityAction?.approximateCost && (
                                <div className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink)' }}>
                                  Est: {t.facilityAction.approximateCost}
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                                {t.status}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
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
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="btn small secondary"
                                  onClick={() => onDownloadPdf && onDownloadPdf(t)}
                                  aria-label={`Save PDF for ${t.id}`}
                                >
                                  <FileDown size={13} aria-hidden="true" />
                                  Save PDF
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mobile-ticket-list">
                  {filteredTickets.map((t) => {
                    const isQueued =
                      t.status === 'HOD Approved - Sent to Facility' ||
                      t.status === 'Direct Request to Facility';
                    const isWip = t.status === 'Work in Progress';
                    return (
                      <div key={t.id} className="mobile-ticket-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                            {t.id}
                          </span>
                          <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t.priority}</span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.items?.[0]?.particulars}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {t.department} · {t.items?.[0]?.location}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span>{t.requesterName}</span>
                          {sanitizeTel(t.requesterMobile) && (
                            <a
                              href={sanitizeTel(t.requesterMobile)}
                              className="mono"
                              style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            >
                              <Phone size={11} aria-hidden="true" />
                              {t.requesterMobile}
                            </a>
                          )}
                        </div>
                        <div>
                          <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {t.status}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          {isQueued && (
                            <button type="button" className="btn small" onClick={() => openQuickModal(t, 'Work in Progress')}>
                              Start Work
                            </button>
                          )}
                          {isWip && (
                            <button type="button" className="btn small green" onClick={() => openQuickModal(t, 'Resolved')}>
                              Mark Resolved
                            </button>
                          )}
                          <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                            View
                          </button>
                          <button type="button" className="btn small secondary" onClick={() => onDownloadPdf && onDownloadPdf(t)}>
                            Save PDF
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* PREVENTIVE MAINTENANCE SCHEDULES PANEL */
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              Recurring Campus Preventive Schedules ({schedules.length})
            </h3>
          </div>

          {schedules.length === 0 ? (
            <div className="empty">No preventive schedules configured yet.</div>
          ) : (
            <>
              <div className="desktop-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ASSET / CHECKLIST TASK</th>
                      <th>DEPARTMENT &amp; LOCATION</th>
                      <th>CADENCE</th>
                      <th>ASSIGNED CREW</th>
                      <th>NEXT DUE</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{s.title}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{s.category}</div>
                        </td>
                        <td>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>{s.department}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{s.location}</div>
                        </td>
                        <td className="tabular-nums" style={{ fontSize: 12, fontWeight: 700 }}>
                          Every {s.cadenceDays}d
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--muted)' }}>{s.assignedTechnician}</td>
                        <td className="tabular-nums" style={{ fontSize: 12, fontWeight: 700 }}>
                          <div>{s.nextDueDate}</div>
                          {s.lastRunAt && (
                            <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500 }}>
                              Last: {s.lastRunAt}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn small"
                              disabled={triggeringId === s.id}
                              onClick={() => handleRunSchedule(s.id)}
                            >
                              <Play size={12} aria-hidden="true" />
                              {triggeringId === s.id ? 'Creating...' : 'Run Now'}
                            </button>
                            {onDeleteSchedule && (
                              <button
                                type="button"
                                className="btn small secondary"
                                style={{ color: 'var(--danger)' }}
                                onClick={() => setDeleteSchedTarget(s)}
                                aria-label={`Delete schedule ${s.title}`}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mobile-ticket-list">
                {schedules.map((s) => (
                  <div key={s.id} className="mobile-ticket-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--ink)' }}>{s.title}</span>
                      <span className="tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>
                        Every {s.cadenceDays}d
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {s.department} · {s.location}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }} className="tabular-nums">
                      Crew: <strong>{s.assignedTechnician}</strong> · Next due: {s.nextDueDate}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn small"
                        disabled={triggeringId === s.id}
                        onClick={() => handleRunSchedule(s.id)}
                      >
                        <Play size={12} aria-hidden="true" />
                        {triggeringId === s.id ? 'Creating...' : 'Run Now'}
                      </button>
                      {onDeleteSchedule && (
                        <button
                          type="button"
                          className="btn small secondary"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeleteSchedTarget(s)}
                          aria-label={`Delete schedule ${s.title}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <CampusContactsSection
        contactsData={contactsData}
        currentUser={currentUser}
        settings={settings}
      />

      {/* Quick Action Modal */}
      <AnimatePresence>
        {quickAction && (
          <ModalShell
            onClose={() => !busy && setQuickAction(null)}
            labelledBy="facility-quick-title"
            maxWidth={480}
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                  <div>
                    <label htmlFor="quick-tech" className="form-label">
                      Assign Technician / Maintenance Crew
                    </label>
                    <select
                      id="quick-tech"
                      className="input"
                      value={technicians.includes(technician) ? technician : '__CUSTOM__'}
                      onChange={(e) => {
                        if (e.target.value !== '__CUSTOM__') setTechnician(e.target.value);
                        else setTechnician('');
                      }}
                    >
                      {technicians.map((tech) => (
                        <option key={tech} value={tech}>
                          {tech}
                        </option>
                      ))}
                      <option value="__CUSTOM__">Custom Technician Name...</option>
                    </select>
                  </div>
                  {!technicians.includes(technician) && (
                    <div>
                      <label htmlFor="quick-tech-custom" className="form-label">
                        Custom Technician Name
                      </label>
                      <input
                        id="quick-tech-custom"
                        type="text"
                        className="input"
                        value={technician}
                        onChange={(e) => setTechnician(e.target.value)}
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="quick-approx-cost" className="form-label">
                      Approximate Cost (Rs., Optional)
                    </label>
                    <input
                      id="quick-approx-cost"
                      type="text"
                      className="input tabular-nums"
                      value={approxCost}
                      onChange={(e) => setApproxCost(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                  <div className="grid-2-col">
                    <div>
                      <label htmlFor="res-voucher-no" className="form-label">
                        Cash Receipt / Voucher No.
                      </label>
                      <input
                        id="res-voucher-no"
                        type="text"
                        className="input mono"
                        value={voucherNo}
                        onChange={(e) => setVoucherNo(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="res-voucher-date" className="form-label">
                        Voucher Date
                      </label>
                      <input
                        id="res-voucher-date"
                        type="date"
                        className="input tabular-nums"
                        value={voucherDate}
                        onChange={(e) => setVoucherDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="res-approx-cost" className="form-label">
                      Actual / Approximate Cost (Rs.)
                    </label>
                    <input
                      id="res-approx-cost"
                      type="text"
                      className="input tabular-nums"
                      value={approxCost}
                      onChange={(e) => setApproxCost(e.target.value)}
                    />
                  </div>
                  <div>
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

      {/* New Preventive Schedule Modal */}
      <AnimatePresence>
        {showSchedModal && (
          <ModalShell
            onClose={() => !schedSaving && setShowSchedModal(false)}
            labelledBy="sched-modal-title"
            maxWidth={520}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 id="sched-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                New Preventive Maintenance Schedule
              </h3>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setShowSchedModal(false)}
                disabled={schedSaving}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateScheduleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label htmlFor="pm-title" className="form-label">Asset / Routine Task Title</label>
                <input
                  id="pm-title"
                  type="text"
                  className="input"
                  value={schedTitle}
                  onChange={(e) => setSchedTitle(e.target.value)}
                  required
                />
              </div>
              <div className="grid-2-col">
                <div>
                  <label htmlFor="pm-dept" className="form-label">Department</label>
                  <select id="pm-dept" className="input" value={schedDept} onChange={(e) => setSchedDept(e.target.value)}>
                    {activeDepartments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pm-cat" className="form-label">Category</label>
                  <select id="pm-cat" className="input" value={schedCat} onChange={(e) => setSchedCat(e.target.value)}>
                    {activeCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-2-col-wide">
                <div>
                  <label htmlFor="pm-loc" className="form-label">Campus Location</label>
                  <input
                    id="pm-loc"
                    type="text"
                    className="input"
                    value={schedLoc}
                    onChange={(e) => setSchedLoc(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pm-days" className="form-label">Interval (Days)</label>
                  <input
                    id="pm-days"
                    type="number"
                    min="1"
                    max="365"
                    className="input tabular-nums"
                    value={schedDays}
                    onChange={(e) => setSchedDays(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pm-tech" className="form-label">Assigned Maintenance Crew</label>
                <select id="pm-tech" className="input" value={schedTech} onChange={(e) => setSchedTech(e.target.value)}>
                  {technicians.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn secondary" onClick={() => setShowSchedModal(false)} disabled={schedSaving}>
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={schedSaving}>
                  {schedSaving ? 'Saving...' : 'Create Schedule'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteSchedTarget && (
          <AlertConfirmDialog
            title="Remove Preventive Schedule?"
            message={`This deletes "${deleteSchedTarget.title}" from recurring facility schedules.`}
            confirmLabel="Remove"
            busy={deletingSched}
            onConfirm={handleConfirmDeleteSchedule}
            onCancel={() => !deletingSched && setDeleteSchedTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
