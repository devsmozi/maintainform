import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  FileDown,
  FileText,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle
} from 'lucide-react';
import { FACILITY_CATEGORIES, PRIORITIES, canStaffDeleteTicket } from '../data/initialData';
import AlertConfirmDialog from '../components/AlertConfirmDialog';
import CampusContactsSection from '../components/CampusContactsSection';

function getStageProgress(status = '') {
  if (status.startsWith('Rejected')) return { pct: 100, color: '#dc2626', label: status };
  if (status === 'Resolved') return { pct: 100, color: '#15803d', label: '4/4 Resolved' };
  if (status === 'Work in Progress') return { pct: 75, color: '#0369a1', label: '3/4 Work in Progress' };
  if (status === 'HOD Approved - Sent to Facility' || status === 'Direct Request to Facility') {
    return { pct: 55, color: '#b45309', label: '2/4 At Facility' };
  }
  if (status === 'HOD Approved - Sent to Principal') {
    return { pct: 45, color: '#6d28d9', label: '2/4 At Principal' };
  }
  return { pct: 25, color: '#d97706', label: '1/4 At HOD' };
}

function downloadStaffCsv(rows) {
  const headers = ['Ticket ID', 'Reference No', 'Date', 'Category', 'Priority', 'Status', 'Particulars', 'Location', 'Verification'];
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `my-requisitions-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function StaffDashboard({
  currentUser,
  settings,
  contactsData,
  tickets,
  onOpenTicket,
  onDeleteTicket,
  onDownloadPdf,
  onResubmitDraft
}) {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeCategories = settings?.categories?.length ? settings.categories : FACILITY_CATEGORIES;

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
    const pendingVerify = myTickets.filter((t) => t.status === 'Resolved' && !t.verificationAction?.rating).length;
    return { total, pendingHod, active, resolved, rejected, pendingVerify };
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
      else if (filterStatus === 'VERIFY') matchStatus = t.status === 'Resolved' && !t.verificationAction?.rating;
      else if (filterStatus === 'REJECTED') matchStatus = String(t.status || '').startsWith('Rejected');

      const matchCat = filterCategory === 'ALL' || t.category === filterCategory;
      const matchPriority = filterPriority === 'ALL' || t.priority === filterPriority;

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

      return matchStatus && matchCat && matchPriority && matchQuery;
    });
  }, [myTickets, filterStatus, filterCategory, filterPriority, searchQuery]);

  const statCards = [
    { key: 'ALL', label: 'All Requisitions', value: counts.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'PENDING_HOD', label: 'Pending HOD Review', value: counts.pendingHod, color: '#b45309', Icon: Clock },
    { key: 'ACTIVE', label: 'Approved & In Facility', value: counts.active, color: '#0369a1', Icon: Wrench },
    {
      key: counts.pendingVerify > 0 ? 'VERIFY' : 'RESOLVED',
      label: counts.pendingVerify > 0 ? `Awaiting Verification (${counts.pendingVerify})` : 'Resolved Orders',
      value: counts.pendingVerify > 0 ? counts.pendingVerify : counts.resolved,
      color: '#15803d',
      Icon: counts.pendingVerify > 0 ? ShieldCheck : CheckCircle2
    }
  ];

  const filterTabs = [
    { id: 'ALL', label: `All (${counts.total})` },
    { id: 'PENDING_HOD', label: `At HOD (${counts.pendingHod})` },
    { id: 'ACTIVE', label: `In Facility (${counts.active})` },
    { id: 'RESOLVED', label: `Resolved (${counts.resolved})` },
    ...(counts.pendingVerify > 0 ? [{ id: 'VERIFY', label: `Needs Verify (${counts.pendingVerify})` }] : []),
    { id: 'REJECTED', label: `Rejected (${counts.rejected})` }
  ];

  const handleExport = () => {
    downloadStaffCsv(
      filteredTickets.map((t) => [
        t.id,
        t.refNo,
        t.date,
        t.category,
        t.priority,
        t.status,
        t.items?.map((it) => it.particulars).join('; ') || '',
        t.items?.map((it) => it.location).join('; ') || '',
        t.verificationAction?.rating || 'Pending'
      ])
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !onDeleteTicket) return;
    setDeleting(true);
    try {
      await onDeleteTicket(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 4 Interactive KPI Stat Cards */}
      <div className="grid-cards-kpi">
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

      {/* Filter Bar & Requisitions Ledger */}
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
                    background: active ? 'var(--primary-soft)' : 'var(--surface)',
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

          <div className="toolbar-controls">
            <select
              aria-label="Filter by category"
              className="input toolbar-select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {activeCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              className="input toolbar-select"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="ALL">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <div className="search-field">
              <input
                type="text"
                className="input"
                aria-label="Search my requisitions"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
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

            <button
              type="button"
              className="btn small secondary"
              onClick={handleExport}
              disabled={filteredTickets.length === 0}
            >
              <Download size={13} aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="empty">
            <FileText size={28} style={{ margin: '0 auto 10px', opacity: 0.45 }} aria-hidden="true" />
            <div>
              {myTickets.length === 0
                ? 'No maintenance requisitions submitted yet.'
                : 'No requisitions match the active filters.'}
            </div>
          </div>
        ) : (
          <>
            <div className="desktop-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>TICKET / REF</th>
                    <th>PARTICULARS &amp; LOCATION</th>
                    <th>STAGE PROGRESS</th>
                    <th>PRIORITY</th>
                    <th>DATE</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => {
                    const isRejected = String(t.status || '').startsWith('Rejected');
                    const needsVerify = t.status === 'Resolved' && !t.verificationAction?.rating;
                    const deletable = canStaffDeleteTicket(t);
                    const stage = getStageProgress(t.status);

                    return (
                      <tr key={t.id}>
                        <td style={{ verticalAlign: 'top' }}>
                          <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                            {t.id}
                          </div>
                          <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                            {t.refNo}
                          </div>
                        </td>
                        <td style={{ verticalAlign: 'top' }}>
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
                          {t.verificationAction?.rating && (
                            <div style={{ fontSize: 11, color: t.verificationAction.rating === 'Satisfactory' ? '#15803d' : '#b45309', marginTop: 4, fontWeight: 700 }}>
                              Verified: {t.verificationAction.rating}
                            </div>
                          )}
                        </td>
                        <td style={{ verticalAlign: 'top', minWidth: 185 }}>
                          <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {t.status}
                          </span>
                          <div style={{ marginTop: 6, height: 5, width: 140, borderRadius: 999, background: 'var(--surface-subtle)', overflow: 'hidden' }}>
                            <div style={{ width: `${stage.pct}%`, height: '100%', background: stage.color, borderRadius: 999 }} />
                          </div>
                          {t.facilityAction?.assignedTechnician && (
                            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                              Assigned: {t.facilityAction.assignedTechnician}
                            </div>
                          )}
                        </td>
                        <td style={{ verticalAlign: 'top' }}>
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
                        <td style={{ verticalAlign: 'top', color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                          {t.date}
                        </td>
                        <td style={{ verticalAlign: 'top', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            {needsVerify && (
                              <button
                                type="button"
                                className="btn small green"
                                onClick={() => onOpenTicket(t)}
                              >
                                <ShieldCheck size={13} aria-hidden="true" />
                                Verify Work
                              </button>
                            )}
                            {isRejected && onResubmitDraft && (
                              <button
                                type="button"
                                className="btn small"
                                onClick={() => onResubmitDraft(t)}
                              >
                                <RotateCcw size={13} aria-hidden="true" />
                                Edit &amp; Resubmit
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn small secondary"
                              onClick={() => onOpenTicket(t)}
                            >
                              <Eye size={13} aria-hidden="true" />
                              View
                            </button>
                            <button
                              type="button"
                              className="btn small secondary"
                              style={{ color: deletable ? 'var(--danger)' : 'var(--muted)' }}
                              disabled={!deletable}
                              title={
                                deletable
                                  ? 'Delete requisition'
                                  : 'Approved or in-progress requisitions cannot be deleted'
                              }
                              onClick={() => setDeleteTarget(t)}
                              aria-label={
                                deletable
                                  ? `Delete requisition ${t.id}`
                                  : `Deletion locked for approved requisition ${t.id}`
                              }
                            >
                              {deletable ? <Trash2 size={13} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}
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

            {/* Responsive Mobile Card List (<640px) */}
            <div className="mobile-ticket-list">
              {filteredTickets.map((t) => {
                const isRejected = String(t.status || '').startsWith('Rejected');
                const needsVerify = t.status === 'Resolved' && !t.verificationAction?.rating;
                const deletable = canStaffDeleteTicket(t);
                return (
                  <div key={t.id} className="mobile-ticket-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                        {t.id}
                      </span>
                      <span className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {t.date}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>
                      {t.items?.[0]?.particulars}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {t.items?.[0]?.location} · {t.priority}
                    </div>
                    <div>
                      <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {t.status}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      {needsVerify && (
                        <button type="button" className="btn small green" onClick={() => onOpenTicket(t)}>
                          Verify Work
                        </button>
                      )}
                      {isRejected && onResubmitDraft && (
                        <button type="button" className="btn small" onClick={() => onResubmitDraft(t)}>
                          Edit &amp; Resubmit
                        </button>
                      )}
                      <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                        View
                      </button>
                      <button
                        type="button"
                        className="btn small secondary"
                        onClick={() => onDownloadPdf && onDownloadPdf(t)}
                      >
                        Save PDF
                      </button>
                      {deletable && (
                        <button
                          type="button"
                          className="btn small secondary"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeleteTarget(t)}
                          aria-label={`Delete ${t.id}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <CampusContactsSection
        contactsData={contactsData}
        currentUser={currentUser}
        settings={settings}
      />

      <AnimatePresence>
        {deleteTarget && (
          <AlertConfirmDialog
            title="Delete Requisition?"
            message={`This will permanently remove requisition ${deleteTarget.id} (${deleteTarget.items?.[0]?.particulars || ''}).`}
            confirmLabel="Delete"
            busy={deleting}
            onConfirm={handleConfirmDelete}
            onCancel={() => !deleting && setDeleteTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
