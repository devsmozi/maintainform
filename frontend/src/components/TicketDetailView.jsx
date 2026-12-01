import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Clock,
  FileDown,
  GraduationCap,
  Play,
  Printer,
  Wrench,
  Zap
} from 'lucide-react';
import AtriaFormSlip from './AtriaFormSlip';
import { printSlipElement } from '../utils/printSlip';
import { downloadRequisitionPdf } from '../utils/pdfSlip';

export default function TicketDetailView({
  ticket,
  currentUser,
  settings,
  onBack,
  onHodDecision,
  onPrincipalDecision,
  onFacilityStatus
}) {
  const slipContainerRef = useRef(null);

  const [hodRoute, setHodRoute] = useState('FACILITY_SUPERVISOR');
  const [hodRemarks, setHodRemarks] = useState('');
  const [hodRejectReason, setHodRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const [principalRemarks, setPrincipalRemarks] = useState('');
  const [principalRejectReason, setPrincipalRejectReason] = useState('');
  const [showPrincipalReject, setShowPrincipalReject] = useState(false);

  const [technicianName, setTechnicianName] = useState(ticket?.facilityAction?.assignedTechnician || '');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ticket) return null;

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

  const handleSavePdf = () => {
    downloadRequisitionPdf(ticket, settings);
  };

  const handlePrint = () => {
    if (window.self !== window.top) {
      downloadRequisitionPdf(ticket, settings);
      return;
    }
    const sheetNode = slipContainerRef.current?.querySelector('.atria-slip-sheet');
    printSlipElement(sheetNode, `Requisition-${ticket.id}`);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1020, margin: '0 auto' }}>
      {/* Top Action Bar */}
      <div
        className="card no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '14px 20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn small secondary" onClick={onBack}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: 17, fontWeight: 800, color: 'var(--primary)' }}>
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
                {ticket.priority}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }} className="tabular-nums">
              Ref: <span className="mono">{ticket.refNo}</span> · {ticket.department} · {ticket.date}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn small secondary" onClick={handleSavePdf}>
            <FileDown size={14} aria-hidden="true" />
            Save PDF
          </button>
          <button type="button" className="btn small" onClick={handlePrint}>
            <Printer size={14} aria-hidden="true" />
            Print Form
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="no-print"
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.25)',
            color: '#dc2626',
            fontSize: 12,
            fontWeight: 600
          }}
        >
          {actionError}
        </div>
      )}

      {/* Workflow Stage Strip */}
      <div className="card no-print" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: 'var(--surface-subtle)',
              border: '1.5px solid var(--primary)'
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 1</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Staff Requisition</div>
            <div style={{ fontSize: 11, color: 'var(--success)', marginTop: 2 }}>Submitted</div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: stepLevel >= 1.5 || stepLevel >= 2 ? 'var(--surface-subtle)' : 'transparent',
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
            <div style={{ fontSize: 11, color: stepLevel >= 2 ? 'var(--success)' : 'var(--warning)', marginTop: 2 }}>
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
              background: stepLevel >= 3 ? 'var(--surface-subtle)' : 'transparent',
              border: `1.5px solid ${stepLevel >= 3 ? 'var(--primary)' : 'var(--line)'}`
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 3</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Facility Execution</div>
            <div style={{ fontSize: 11, color: stepLevel >= 3 ? 'var(--secondary)' : 'var(--muted)', marginTop: 2 }}>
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
              background: stepLevel === 4 ? 'var(--surface-subtle)' : 'transparent',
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

      {/* Role Action Panels (Hidden on print) */}
      {ticket.status === 'Submitted to HOD' && canHodAct && (
        <div
          className="card no-print"
          style={{
            border: '1.5px solid rgba(109, 40, 217, 0.35)',
            background: 'var(--primary-soft)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Building2 size={18} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Head of Department Authorization
            </h3>
          </div>

          {!showRejectForm ? (
            <div>
              <div style={{ marginBottom: 14 }}>
                <span className="form-label">Select Routing Destination</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      borderRadius: 10,
                      border: `1.5px solid ${hodRoute === 'FACILITY_SUPERVISOR' ? 'var(--primary)' : 'var(--line)'}`,
                      background: 'var(--surface)',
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
                        Direct repair, servicing &amp; routine maintenance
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
                      border: `1.5px solid ${hodRoute === 'PRINCIPAL' ? 'var(--primary)' : 'var(--line)'}`,
                      background: 'var(--surface)',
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
                        Requires Principal sanction before Facility work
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
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, fontSize: 12 }}
                >
                  Reject Requisition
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
                  {busy ? 'Submitting...' : 'Approve & Route'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="hod-reject-reason" className="form-label" style={{ color: '#dc2626' }}>
                  Rejection Reason (Optional)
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
                <button type="button" className="btn small secondary" onClick={() => setShowRejectForm(false)} disabled={busy}>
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

      {ticket.status === 'HOD Approved - Sent to Principal' && isPrincipal && (
        <div
          className="card no-print"
          style={{
            border: '1.5px solid rgba(55, 48, 163, 0.3)',
            background: 'var(--primary-soft)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <GraduationCap size={18} style={{ color: 'var(--primary)' }} aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
              Principal Sanction Desk
            </h3>
          </div>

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
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, fontSize: 12 }}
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
                  {busy ? 'Sanctioning...' : 'Sanction & Dispatch to Facility'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label htmlFor="prn-reject-reason" className="form-label" style={{ color: '#dc2626' }}>
                  Rejection Reason (Optional)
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
                <button type="button" className="btn small secondary" onClick={() => setShowPrincipalReject(false)} disabled={busy}>
                  Back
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

      {isFacilitySupervisor &&
        (ticket.status === 'HOD Approved - Sent to Facility' ||
          ticket.status === 'Direct Request to Facility' ||
          ticket.status === 'Work in Progress') && (
          <div
            className="card no-print"
            style={{
              border: '1.5px solid rgba(180, 83, 9, 0.35)',
              background: 'rgba(217, 119, 6, 0.08)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Wrench size={18} style={{ color: '#b45309' }} aria-hidden="true" />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                Facility Execution Control
              </h3>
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
                    Work in Progress · Started {ticket.facilityAction?.startedAt || 'Today'}
                  </div>
                  <label htmlFor="fac-notes" className="form-label">Resolution &amp; Completion Notes</label>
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

      {/* Official Atria Requisition Form (Always rendered cleanly on View!) */}
      <div className="card" style={{ padding: 18 }}>
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
            gap: 10
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)', letterSpacing: '0.04em' }}>
            OFFICIAL REQUISITION FORM
          </span>
          <button type="button" className="btn small secondary" onClick={handlePrint}>
            <Printer size={13} aria-hidden="true" />
            Print Form
          </button>
        </div>

        <div ref={slipContainerRef} style={{ overflowX: 'auto' }}>
          <AtriaFormSlip data={ticket} settings={settings} />
        </div>
      </div>

      {/* Audit Timeline (Hidden on print) */}
      <div className="card no-print">
        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)', marginBottom: 12 }}>
          Workflow Timeline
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
                background: 'var(--surface-subtle)',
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
                  <div style={{ marginTop: 4, color: 'var(--ink)' }}>
                    {log.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
