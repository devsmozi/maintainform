import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  ClipboardList,
  FileDown,
  GraduationCap,
  IndianRupee,
  Phone,
  Search,
  Wrench,
  XCircle
} from 'lucide-react';
import { getTicketAgeHours, parseCostAmount } from '../data/initialData';
import CampusContactsSection from '../components/CampusContactsSection';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

export default function HodDashboard({
  currentUser,
  settings,
  contactsData,
  tickets,
  onOpenTicket,
  onDownloadPdf,
  onHodBulkApprove
}) {
  const [filterMode, setFilterMode] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState('');

  const deptTickets = useMemo(() => {
    return tickets.filter((t) => t.department === currentUser.department);
  }, [tickets, currentUser.department]);

  const pendingReview = useMemo(() => {
    return deptTickets.filter((t) => t.status === 'Submitted to HOD');
  }, [deptTickets]);

  useEffect(() => {
    const validSet = new Set(pendingReview.map((t) => t.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [pendingReview]);

  const counts = useMemo(() => {
    const slaOverdue = pendingReview.filter((t) => getTicketAgeHours(t) > 48).length;
    const deptCost = deptTickets.reduce(
      (sum, t) => sum + parseCostAmount(t.disbursementAction?.amount || t.facilityAction?.approximateCost),
      0
    );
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
      rejected: deptTickets.filter((t) => String(t.status || '').startsWith('Rejected')).length,
      slaOverdue,
      deptCost
    };
  }, [deptTickets, pendingReview]);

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

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPending = () => {
    if (selectedIds.length === pendingReview.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingReview.map((t) => t.id));
    }
  };

  const handleBulkApproveToFacility = async () => {
    if (!onHodBulkApprove || selectedIds.length === 0) return;
    setBulkError('');
    setBulkBusy(true);
    try {
      await onHodBulkApprove({
        ids: selectedIds,
        forwardTo: 'FACILITY_SUPERVISOR',
        remarks: 'Department bulk endorsement to Campus Facility Team'
      });
      setSelectedIds([]);
    } catch (err) {
      setBulkError(err.message || 'Unable to bulk-approve selected requisitions.');
    } finally {
      setBulkBusy(false);
    }
  };

  const statCards = [
    { key: 'ALL', label: 'Department Total', value: counts.total, color: '#3730a3', Icon: ClipboardList },
    { key: 'PENDING', label: 'Awaiting HOD Review', value: counts.pending, color: '#b45309', Icon: Clock },
    { key: 'PRINCIPAL', label: 'At Principal Office', value: counts.principal, color: '#6d28d9', Icon: GraduationCap },
    { key: 'FACILITY', label: 'With Facility Team', value: counts.facility, color: '#0369a1', Icon: Wrench },
    { key: 'RESOLVED', label: 'Department Resolved', value: counts.resolved, color: '#15803d', Icon: CheckCircle2 }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Department Budget & SLA Summary Bar */}
      <div
        className="card"
        style={{
          padding: '12px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IndianRupee size={16} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
            Department Recorded Spend / Est. Cost:{' '}
            <span className="tabular-nums" style={{ color: 'var(--primary)', fontWeight: 800 }}>
              Rs. {counts.deptCost.toLocaleString('en-IN')}
            </span>
          </span>
        </div>

        {counts.slaOverdue > 0 && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 9,
              background: 'rgba(220, 38, 38, 0.1)',
              color: '#dc2626',
              fontSize: 12,
              fontWeight: 700
            }}
            className="tabular-nums"
          >
            <AlertTriangle size={14} aria-hidden="true" />
            {counts.slaOverdue} pending requisition{counts.slaOverdue > 1 ? 's' : ''} past 48h SLA
          </div>
        )}
      </div>

      {/* 5 Interactive Stat Filter Cards */}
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

      {/* Pending Action Queue with Multi-Select Bulk Approve */}
      {pendingReview.length > 0 && (
        <div
          className="card"
          style={{
            border: '1.5px solid rgba(109, 40, 217, 0.3)',
            background: 'var(--primary-soft)'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: 14,
              gap: 10
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Awaiting Your Review ({pendingReview.length})
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn small secondary" onClick={toggleSelectAllPending}>
                <CheckSquare size={13} aria-hidden="true" />
                {selectedIds.length === pendingReview.length ? 'Clear Selection' : 'Select All'}
              </button>
              {selectedIds.length > 0 && onHodBulkApprove && (
                <button
                  type="button"
                  className="btn small green"
                  disabled={bulkBusy}
                  onClick={handleBulkApproveToFacility}
                >
                  {bulkBusy ? 'Approving...' : `Bulk Approve to Facility (${selectedIds.length})`}
                </button>
              )}
            </div>
          </div>

          {bulkError && (
            <div
              role="alert"
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                background: 'rgba(220, 38, 38, 0.1)',
                color: '#dc2626',
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 12
              }}
            >
              {bulkError}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 12 }}>
            {pendingReview.map((t) => {
              const ageHours = getTicketAgeHours(t);
              const overdue = ageHours > 48;
              const isSelected = selectedIds.includes(t.id);
              return (
                <div
                  key={t.id}
                  style={{
                    background: 'var(--surface)',
                    border: `1.5px solid ${isSelected ? 'var(--primary)' : overdue ? 'rgba(220, 38, 38, 0.4)' : 'var(--line)'}`,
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
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(t.id)}
                          aria-label={`Select ${t.id} for bulk approval`}
                        />
                        <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)' }}>
                          {t.id}
                        </span>
                      </label>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {overdue && (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#dc2626' }} className="tabular-nums">
                            {ageHours}h SLA
                          </span>
                        )}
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
                    {sanitizeTel(t.requesterMobile) && (
                      <div style={{ marginTop: 6 }}>
                        <a href={sanitizeTel(t.requesterMobile)} className="btn small secondary" style={{ fontSize: 11 }}>
                          <Phone size={11} aria-hidden="true" />
                          <span className="tabular-nums">{t.requesterMobile}</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn small secondary"
                      onClick={() => onDownloadPdf && onDownloadPdf(t)}
                      aria-label={`Save PDF for ${t.id}`}
                    >
                      <FileDown size={13} aria-hidden="true" />
                      Save PDF
                    </button>
                    <button type="button" className="btn small" onClick={() => onOpenTicket(t)}>
                      Review &amp; Decide
                    </button>
                  </div>
                </div>
              );
            })}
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
                  background: filterMode === 'REJECTED' ? 'rgba(220, 38, 38, 0.12)' : 'var(--surface)',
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

          <div className="search-field">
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
          <>
            <div className="desktop-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>TICKET</th>
                    <th>REQUESTER</th>
                    <th>PARTICULARS &amp; LOCATION</th>
                    <th>STATUS</th>
                    <th>DATE</th>
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                          {t.id}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.priority}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.requesterName}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{t.requesterId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.items?.[0]?.particulars}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.items?.[0]?.location}</div>
                      </td>
                      <td>
                        <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                        {t.date}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                            {t.status === 'Submitted to HOD' ? 'Decide' : 'View'}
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
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mobile-ticket-list">
              {filteredTickets.map((t) => (
                <div key={t.id} className="mobile-ticket-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                      {t.id}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {t.date}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.items?.[0]?.particulars}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {t.requesterName} · {t.items?.[0]?.location}
                  </div>
                  <div>
                    <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {t.status}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                      {t.status === 'Submitted to HOD' ? 'Decide' : 'View'}
                    </button>
                    <button type="button" className="btn small secondary" onClick={() => onDownloadPdf && onDownloadPdf(t)}>
                      Save PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <CampusContactsSection
        contactsData={contactsData}
        currentUser={currentUser}
        settings={settings}
      />
    </div>
  );
}
