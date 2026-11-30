import React, { useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  Play,
  Printer,
  Wrench,
  X,
  Zap
} from 'lucide-react';
import ModalShell from './ModalShell';

export default function TicketDetailModal({
  ticket,
  currentUser,
  onClose,
  onHodDecision,
  onPrincipalDecision,
  onFacilityStatus,
  onOpenPrint
}) {
  if (!ticket) return null;

  const [hodRoute, setHodRoute] = useState('FACILITY_SUPERVISOR');
  const [hodRemarks, setHodRemarks] = useState('');
  const [hodRejectReason, setHodRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const [principalRemarks, setPrincipalRemarks] = useState('');
  const [principalRejectReason, setPrincipalRejectReason] = useState('');
  const [showPrincipalReject, setShowPrincipalReject] = useState(false);

  const [technicianName, setTechnicianName] = useState(ticket.facilityAction?.assignedTechnician || '');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const isHodForThisTicket =
    currentUser.role === 'HOD' && currentUser.department === ticket.department;
  const canHodAct = isHodForThisTicket || currentUser.role === 'ADMIN';
  const isPrincipal = currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';
  const isFacilitySupervisor =
    currentUser.role === 'FACILITY_SUPERVISOR' || currentUser.role === 'ADMIN';

  const runAction = async (fn) => {
    setActionError('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setActionError(err.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const getStepStatus = () => {
    if (ticket.status.startsWith('Rejected')) return 'rejected';
    if (ticket.status === 'Resolved') return 4;
    if (ticket.status === 'Work in Progress') return 3;
    if (
      ticket.status === 'HOD Approved - Sent to Facility' ||
      ticket.status === 'Direct Request to Facility'
    ) {
      return 2;
    }
    if (ticket.status === 'HOD Approved - Sent to Principal') return 1.5;
    return 1;
  };

  const stepLevel = getStepStatus();

  return (
    <ModalShell onClose={onClose} labelledBy="ticket-detail-title" maxWidth={860}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span id="ticket-detail-title" className="mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)' }}>
              {ticket.id}
            </span>
            <span className={`status-pill ${ticket.status.toLowerCase().replace(/\s+/g, '-')}`}>
              {ticket.status}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 999,
                background:
                  ticket.priority === 'Urgency'
                    ? 'rgba(220, 38, 38, 0.1)'
                    : ticket.priority === 'Priority'
                    ? 'rgba(180, 83, 9, 0.1)'
                    : 'rgba(3, 105, 161, 0.1)',
                color:
                  ticket.priority === 'Urgency'
                    ? '#dc2626'
                    : ticket.priority === 'Priority'
                    ? '#b45309'
                    : '#0369a1'
              }}
            >
              {ticket.priority} Requirement
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }} className="tabular-nums">
            Ref: <span className="mono">{ticket.refNo}</span> · {ticket.department} · Raised by {ticket.requesterName} on {ticket.date}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn small secondary"
            onClick={() => onOpenPrint(ticket)}
            aria-label="Print official Atria slip"
          >
            <Printer size={14} aria-hidden="true" />
            Print Slip
          </button>
          <button type="button" className="btn small secondary" onClick={onClose} aria-label="Close details">
            <X size={14} aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.25)',
            color: '#dc2626',
            fontSize: 12,
            fontWeight: 600,
            marginBottom: 16
          }}
        >
          {actionError}
        </div>
      )}

      {/* WORKFLOW PROGRESS TRACKER */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid var(--line)',
          borderRadius: 14,
          padding: '14px 16px',
          marginBottom: 20
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 10 }}>
          Institutional Workflow Pipeline
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: '#ffffff',
              border: '1.5px solid var(--primary)'
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 1</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Staff Requisition</div>
            <div style={{ fontSize: 11, color: '#15803d', marginTop: 2 }}>Submitted</div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: stepLevel >= 1.5 || stepLevel >= 2 ? '#ffffff' : 'transparent',
              border: `1.5px solid ${
                stepLevel === 'rejected' && ticket.status.includes('HOD')
                  ? '#dc2626'
                  : stepLevel >= 1.5 || stepLevel >= 2
                  ? 'var(--primary)'
                  : 'var(--line)'
              }`
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 2</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>HOD Review</div>
            <div style={{ fontSize: 11, color: stepLevel >= 2 ? '#15803d' : '#b45309', marginTop: 2 }}>
              {ticket.status === 'Submitted to HOD'
                ? 'Pending Review'
                : ticket.status.includes('Rejected by HOD')
                ? 'Rejected'
                : 'Approved'}
            </div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: stepLevel >= 3 ? '#ffffff' : 'transparent',
              border: `1.5px solid ${stepLevel >= 3 ? 'var(--primary)' : 'var(--line)'}`
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 3</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Facility Execution</div>
            <div style={{ fontSize: 11, color: stepLevel >= 3 ? '#0369a1' : 'var(--muted)', marginTop: 2 }}>
              {ticket.status === 'Work in Progress'
                ? 'In Progress'
                : stepLevel >= 4
                ? 'Executed'
                : 'Pending Dispatch'}
            </div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: stepLevel === 4 ? '#ffffff' : 'transparent',
              border: `1.5px solid ${stepLevel === 4 ? '#15803d' : 'var(--line)'}`
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 4</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Resolved</div>
            <div style={{ fontSize: 11, color: stepLevel === 4 ? '#15803d' : 'var(--muted)', marginTop: 2 }}>
              {stepLevel === 4 ? 'Completed' : 'Pending'}
            </div>
          </div>
        </div>
      </div>

      {/* REQUISITION PARTICULARS TABLE */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink)', marginBottom: 8 }}>
          Particulars &amp; Reported Issues ({ticket.items?.length || 1} item{ticket.items?.length > 1 ? 's' : ''})
        </div>
        <div style={{ border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                <th style={{ padding: '8px 12px', width: 40 }}>#</th>
                <th style={{ padding: '8px 12px' }}>Particulars</th>
                <th style={{ padding: '8px 12px' }}>Nature of the Issue</th>
                <th style={{ padding: '8px 12px' }}>Location</th>
                <th style={{ padding: '8px 12px', width: 70 }}>Qty</th>
                <th style={{ padding: '8px 12px' }}>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {ticket.items?.map((it, idx) => (
                <tr key={idx} style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }} className="tabular-nums">{it.sn || idx + 1}</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--ink)' }}>{it.particulars}</td>
                  <td style={{ padding: '10px 12px' }}>{it.issue}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--muted)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={12} aria-hidden="true" />
                      {it.location}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px' }} className="tabular-nums">{it.qty || '1'}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--muted)' }}>{it.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. HOD ACTION PANEL */}
      {ticket.status === 'Submitted to HOD' && canHodAct && (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            border: '1.5px solid rgba(109, 40, 217, 0.35)',
            background: '#faf5ff',
            marginBottom: 20
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Building2 size={18} style={{ color: '#6d28d9' }} aria-hidden="true" />
            <div>
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                Head of Department (HOD) Authorization
              </h4>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                Approve and route this requisition, or reject with optional reason.
              </div>
            </div>
          </div>

          {!showRejectForm ? (
            <div>
              <div style={{ marginBottom: 14 }}>
                <span className="form-label">Select Action Destination</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      borderRadius: 10,
                      border: `1.5px solid ${hodRoute === 'FACILITY_SUPERVISOR' ? '#6d28d9' : 'var(--line)'}`,
                      background: '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="hodRoute"
                      value="FACILITY_SUPERVISOR"
                      checked={hodRoute === 'FACILITY_SUPERVISOR'}
                      onChange={() => setHodRoute('FACILITY_SUPERVISOR')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <strong style={{ fontSize: 13, display: 'block', color: 'var(--ink)' }}>
                        Send to Facility Supervisor
                      </strong>
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                        Direct repair/service; routine laboratory &amp; classroom maintenance.
                      </span>
                    </div>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      borderRadius: 10,
                      border: `1.5px solid ${hodRoute === 'PRINCIPAL' ? '#6d28d9' : 'var(--line)'}`,
                      background: '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <input
                      type="radio"
                      name="hodRoute"
                      value="PRINCIPAL"
                      checked={hodRoute === 'PRINCIPAL'}
                      onChange={() => setHodRoute('PRINCIPAL')}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <strong style={{ fontSize: 13, display: 'block', color: 'var(--ink)' }}>
                        Forward to Principal
                      </strong>
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                        Requires institutional sanction or high-level authorization.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label htmlFor="hod-remarks" className="form-label">HOD Endorsement Remarks (Optional)</label>
                <input
                  id="hod-remarks"
                  type="text"
                  className="input"
                  value={hodRemarks}
                  onChange={(e) => setHodRemarks(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowRejectForm(true)}
                  disabled={busy}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  Reject Requisition Instead
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onHodDecision(ticket.id, {
                        decision: 'APPROVE',
                        forwardTo: hodRoute,
                        remarks: hodRemarks.trim()
                      })
                    )
                  }
                >
                  <Check size={14} aria-hidden="true" />
                  {busy ? 'Submitting...' : 'Approve Requisition'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="hod-reject-reason" className="form-label" style={{ color: '#dc2626' }}>
                  Reason for Rejection (Optional)
                </label>
                <textarea
                  id="hod-reject-reason"
                  className="input"
                  rows={2}
                  value={hodRejectReason}
                  onChange={(e) => setHodRejectReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setShowRejectForm(false)}
                  disabled={busy}
                >
                  Back to Approval
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onHodDecision(ticket.id, {
                        decision: 'REJECT',
                        remarks: hodRejectReason.trim()
                      })
                    )
                  }
                >
                  {busy ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. PRINCIPAL ACTION PANEL */}
      {ticket.status === 'HOD Approved - Sent to Principal' && isPrincipal && (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            border: '1.5px solid rgba(55, 48, 163, 0.3)',
            background: '#eef2ff',
            marginBottom: 20
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <GraduationCap size={18} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            <div>
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                Office of the Principal — Executive Sanction
              </h4>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                Forwarded by {ticket.hodAction?.hodName || 'HOD'}. Review and dispatch to Facility Supervisor.
              </div>
            </div>
          </div>

          {ticket.hodAction?.remarks && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: '#ffffff',
                border: '1px solid var(--line)',
                marginBottom: 14,
                fontSize: 12
              }}
            >
              <strong>HOD Endorsement:</strong> {ticket.hodAction.remarks}
            </div>
          )}

          {!showPrincipalReject ? (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="prn-remarks" className="form-label">Principal Sanction Remarks (Optional)</label>
                <input
                  id="prn-remarks"
                  type="text"
                  className="input"
                  value={principalRemarks}
                  onChange={(e) => setPrincipalRemarks(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowPrincipalReject(true)}
                  disabled={busy}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  Reject Sanction
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onPrincipalDecision(ticket.id, {
                        decision: 'APPROVE',
                        remarks: principalRemarks.trim()
                      })
                    )
                  }
                >
                  <Zap size={14} aria-hidden="true" />
                  {busy ? 'Sanctioning...' : 'Sanction & Dispatch to Facility Supervisor'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="prn-reject-reason" className="form-label" style={{ color: '#dc2626' }}>
                  Reason for Executive Rejection (Optional)
                </label>
                <textarea
                  id="prn-reject-reason"
                  className="input"
                  rows={2}
                  value={principalRejectReason}
                  onChange={(e) => setPrincipalRejectReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={() => setShowPrincipalReject(false)}
                  disabled={busy}
                >
                  Back to Sanction
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onPrincipalDecision(ticket.id, {
                        decision: 'REJECT',
                        remarks: principalRejectReason.trim()
                      })
                    )
                  }
                >
                  {busy ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. FACILITY SUPERVISOR ACTION PANEL */}
      {isFacilitySupervisor &&
        (ticket.status === 'HOD Approved - Sent to Facility' ||
          ticket.status === 'Direct Request to Facility' ||
          ticket.status === 'Work in Progress') && (
          <div
            style={{
              padding: 18,
              borderRadius: 14,
              border: '1.5px solid rgba(180, 83, 9, 0.35)',
              background: '#fffbeb',
              marginBottom: 20
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Wrench size={18} style={{ color: '#b45309' }} aria-hidden="true" />
              <div>
                <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                  Campus Estate &amp; Facility Execution
                </h4>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Authorized for field service. Mark Work in Progress and Resolved when completed.
                </div>
              </div>
            </div>

            {ticket.status !== 'Work in Progress' ? (
              <div>
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="fac-tech" className="form-label">Assign Technician / Crew (Optional)</label>
                  <input
                    id="fac-tech"
                    type="text"
                    className="input"
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onFacilityStatus(ticket.id, {
                        status: 'Work in Progress',
                        assignedTechnician: technicianName.trim()
                      })
                    )
                  }
                >
                  <Play size={14} aria-hidden="true" />
                  {busy ? 'Updating...' : 'Mark Work in Progress'}
                </button>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 700, marginBottom: 8 }}>
                    Currently in Progress · Started {ticket.facilityAction?.startedAt || 'Today'}
                  </div>
                  <label htmlFor="fac-notes" className="form-label">Service Completion &amp; Testing Notes</label>
                  <textarea
                    id="fac-notes"
                    className="input"
                    rows={2}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn green"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        onFacilityStatus(ticket.id, {
                          status: 'Resolved',
                          resolutionNotes: resolutionNotes.trim()
                        })
                      )
                    }
                  >
                    <Check size={14} aria-hidden="true" />
                    {busy ? 'Resolving...' : 'Mark Work Resolved'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      {/* AUDIT LOG TIMELINE */}
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink)', marginBottom: 10 }}>
          Institutional Movement History
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ticket.timeline?.map((log, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 14px',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid var(--line)',
                fontSize: 12
              }}
            >
              <Clock size={15} style={{ color: 'var(--muted)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, gap: 10 }}>
                  <span style={{ color: 'var(--ink)' }}>{log.action}</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 500 }} className="tabular-nums">
                    {log.at}
                  </span>
                </div>
                <div style={{ color: 'var(--muted)', marginTop: 2 }}>
                  by <strong>{log.by}</strong> ({log.role})
                </div>
                {log.notes && (
                  <div style={{ marginTop: 4, color: '#475569' }}>
                    {log.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}
