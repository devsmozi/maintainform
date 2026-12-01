import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileDown,
  IndianRupee,
  Phone,
  ReceiptText,
  Search
} from 'lucide-react';
import { parseCostAmount } from '../data/initialData';
import CampusContactsSection from '../components/CampusContactsSection';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

export default function AccountsDashboard({
  currentUser,
  settings,
  contactsData,
  tickets,
  onOpenTicket,
  onDownloadPdf
}) {
  const [filterMode, setFilterMode] = useState('PENDING_VERIFY');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(() => {
    const resolvedOrders = tickets.filter((t) => t.status === 'Resolved');
    const pendingVerify = resolvedOrders.filter((t) => !t.accountsAction?.verified);
    const verifiedBills = tickets.filter((t) => t.accountsAction?.verified);
    const totalDisbursed = tickets.reduce(
      (sum, t) => sum + parseCostAmount(t.disbursementAction?.amount),
      0
    );
    const totalEstimated = tickets.reduce(
      (sum, t) => sum + parseCostAmount(t.facilityAction?.approximateCost),
      0
    );
    return {
      resolvedCount: resolvedOrders.length,
      pendingCount: pendingVerify.length,
      verifiedCount: verifiedBills.length,
      totalDisbursed,
      totalEstimated
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      let match = true;
      if (filterMode === 'PENDING_VERIFY') match = t.status === 'Resolved' && !t.accountsAction?.verified;
      else if (filterMode === 'VERIFIED') match = Boolean(t.accountsAction?.verified);
      else if (filterMode === 'WITH_COST') {
        match = Boolean(t.facilityAction?.approximateCost || t.disbursementAction?.amount);
      }

      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        (t.requesterName || '').toLowerCase().includes(q) ||
        (t.facilityAction?.voucherNo || '').toLowerCase().includes(q) ||
        (t.disbursementAction?.chequeOrCashNo || '').toLowerCase().includes(q) ||
        t.items?.some((it) => it.particulars.toLowerCase().includes(q));

      return match && matchQuery;
    });
  }, [tickets, filterMode, searchQuery]);

  const statCards = [
    { key: 'PENDING_VERIFY', label: 'Pending Bill Verification', value: metrics.pendingCount, color: '#b45309', Icon: Clock },
    { key: 'VERIFIED', label: 'Verified & Signed Bills', value: metrics.verifiedCount, color: '#0f766e', Icon: CheckCircle2 },
    { key: 'WITH_COST', label: 'Estimated Spend (Rs.)', value: `₹${metrics.totalEstimated.toLocaleString('en-IN')}`, color: '#3730a3', Icon: IndianRupee },
    { key: 'ALL', label: 'Total Disbursed (Rs.)', value: `₹${metrics.totalDisbursed.toLocaleString('en-IN')}`, color: '#15803d', Icon: ReceiptText }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'PENDING_VERIFY', label: `Pending Bills (${metrics.pendingCount})` },
              { id: 'VERIFIED', label: `Verified (${metrics.verifiedCount})` },
              { id: 'WITH_COST', label: 'Cost Recorded' },
              { id: 'ALL', label: `All Orders (${tickets.length})` }
            ].map((tab) => {
              const active = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterMode(tab.id)}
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
            <div className="search-field">
              <input
                type="text"
                className="input"
                aria-label="Search accounts ledger"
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
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="empty">No requisitions match this accounts view.</div>
        ) : (
          <>
            <div className="desktop-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>TICKET</th>
                    <th>DEPARTMENT &amp; WORK</th>
                    <th>VOUCHER / EST. COST</th>
                    <th>ACCOUNTS &amp; DISBURSEMENT</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => {
                    const verified = Boolean(t.accountsAction?.verified);
                    const verifiedDate = t.accountsAction?.verifiedAt || t.accountsAction?.date;
                    return (
                      <tr key={t.id}>
                        <td>
                          <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                            {t.id}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.date}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{t.items?.[0]?.particulars}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.department}</div>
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
                        <td className="tabular-nums" style={{ fontSize: 12 }}>
                          <div>Est: {t.facilityAction?.approximateCost || '—'}</div>
                          <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                            {t.facilityAction?.voucherNo
                              ? `Voucher ${t.facilityAction.voucherNo}`
                              : 'No voucher yet'}
                          </div>
                        </td>
                        <td style={{ fontSize: 12 }}>
                          <div style={{ fontWeight: 700, color: verified ? '#15803d' : '#b45309' }}>
                            {verified
                              ? verifiedDate
                                ? `Verified (${verifiedDate})`
                                : 'Bill Verified'
                              : 'Awaiting Bill Sign-off'}
                          </div>
                          {t.disbursementAction?.amount && (
                            <div className="tabular-nums" style={{ fontSize: 11, color: 'var(--muted)' }}>
                              Disbursed: Rs. {t.disbursementAction.amount}
                              {t.disbursementAction?.chequeOrCashNo
                                ? ` · ${t.disbursementAction.chequeOrCashNo}`
                                : ''}
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button type="button" className="btn small" onClick={() => onOpenTicket(t)}>
                              {verified ? 'View' : 'Verify / Disburse'}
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
                const verified = Boolean(t.accountsAction?.verified);
                const verifiedDate = t.accountsAction?.verifiedAt || t.accountsAction?.date;
                return (
                  <div key={t.id} className="mobile-ticket-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)' }}>{t.id}</span>
                      <span className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t.date}</span>
                    </div>
                    <div style={{ fontWeight: 700 }}>{t.items?.[0]?.particulars}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {t.department} · {t.requesterName}
                    </div>
                    {sanitizeTel(t.requesterMobile) && (
                      <div>
                        <a
                          href={sanitizeTel(t.requesterMobile)}
                          className="mono"
                          style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Phone size={11} aria-hidden="true" />
                          {t.requesterMobile}
                        </a>
                      </div>
                    )}
                    <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <span>Est: {t.facilityAction?.approximateCost || '—'}</span>
                      {t.facilityAction?.voucherNo && <span>Voucher {t.facilityAction.voucherNo}</span>}
                      {t.disbursementAction?.amount && <span>Disbursed: Rs. {t.disbursementAction.amount}</span>}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: verified ? '#15803d' : '#b45309' }}>
                      {verified
                        ? verifiedDate
                          ? `Verified (${verifiedDate})`
                          : 'Bill Verified'
                        : 'Pending Bill Verification'}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <button type="button" className="btn small" onClick={() => onOpenTicket(t)}>
                        {verified ? 'View' : 'Verify / Disburse'}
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

      <CampusContactsSection
        contactsData={contactsData}
        currentUser={currentUser}
        settings={settings}
      />
    </div>
  );
}

