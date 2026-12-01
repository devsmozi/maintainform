import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  FileDown,
  GraduationCap,
  Image as ImageIcon,
  Mail,
  Phone,
  Play,
  Printer,
  ReceiptText,
  RotateCcw,
  Wrench,
  Zap
} from 'lucide-react';
import AtriaFormSlip from './AtriaFormSlip';
import { printSlipElement } from '../utils/printSlip';
import { downloadRequisitionPdf } from '../utils/pdfSlip';
import { DEFAULT_TECHNICIANS } from '../data/initialData';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

function sanitizeMailto(email) {
  const clean = String(email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? `mailto:${clean}` : '';
}

export default function TicketDetailView({
  ticket,
  currentUser,
  settings,
  contactsData,
  onBack,
  onHodDecision,
  onPrincipalDecision,
  onFacilityStatus,
  onVerifyTicket,
  onAccountsDisbursement,
  onResubmitDraft
}) {
  const slipContainerRef = useRef(null);
  const technicians = settings?.technicians?.length ? settings.technicians : DEFAULT_TECHNICIANS;

  const [hodRoute, setHodRoute] = useState('FACILITY_SUPERVISOR');
  const [hodRemarks, setHodRemarks] = useState('');
  const [hodRejectReason, setHodRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const [principalRemarks, setPrincipalRemarks] = useState('');
  const [principalRejectReason, setPrincipalRejectReason] = useState('');
  const [showPrincipalReject, setShowPrincipalReject] = useState(false);

  const [technicianName, setTechnicianName] = useState(
    ticket?.facilityAction?.assignedTechnician || technicians[0] || ''
  );
  const [approxCost, setApproxCost] = useState(ticket?.facilityAction?.approximateCost || '');
  const [voucherNo, setVoucherNo] = useState(ticket?.facilityAction?.voucherNo || '');
  const [voucherDate, setVoucherDate] = useState(
    ticket?.facilityAction?.voucherDate || new Date().toISOString().split('T')[0]
  );
  const [resolutionNotes, setResolutionNotes] = useState('');

  const [verifyNotes, setVerifyNotes] = useState('');

  const [verifyBillCheck, setVerifyBillCheck] = useState(currentUser.role === 'ACCOUNTS');
  const [billNote, setBillNote] = useState(ticket?.accountsAction?.billNote || '');
  const [disbAmount, setDisbAmount] = useState(
    ticket?.disbursementAction?.amount || ticket?.facilityAction?.approximateCost || ''
  );
  const [disbRef, setDisbRef] = useState(ticket?.disbursementAction?.chequeOrCashNo || '');
  const [disbDate, setDisbDate] = useState(
    ticket?.disbursementAction?.date || new Date().toISOString().split('T')[0]
  );
  const [disbRecipient, setDisbRecipient] = useState(
    ticket?.disbursementAction?.recipientSign || ''
  );

  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // Reset per-ticket decision fields whenever switching tickets
  useEffect(() => {
    setHodRoute('FACILITY_SUPERVISOR');
    setHodRemarks('');
    setHodRejectReason('');
    setShowRejectForm(false);
    setPrincipalRemarks('');
    setPrincipalRejectReason('');
    setShowPrincipalReject(false);
    setResolutionNotes('');
    setVerifyNotes('');
    setActionError('');
  }, [ticket?.id]);

  // Keep Facility & Accounts fields synchronized with latest ticket data
  useEffect(() => {
    if (!ticket) return;
    setTechnicianName(ticket.facilityAction?.assignedTechnician || technicians[0] || '');
    setApproxCost(ticket.facilityAction?.approximateCost || '');
    setVoucherNo(ticket.facilityAction?.voucherNo || '');
    setVoucherDate(ticket.facilityAction?.voucherDate || new Date().toISOString().split('T')[0]);
    setVerifyBillCheck(
      currentUser.role === 'ACCOUNTS' ? true : Boolean(ticket.accountsAction?.verified)
    );
    setBillNote(ticket.accountsAction?.billNote || '');
    setDisbAmount(ticket.disbursementAction?.amount || ticket.facilityAction?.approximateCost || '');
    setDisbRef(ticket.disbursementAction?.chequeOrCashNo || '');
    setDisbDate(ticket.disbursementAction?.date || new Date().toISOString().split('T')[0]);
    setDisbRecipient(ticket.disbursementAction?.recipientSign || '');
  }, [ticket, technicians, currentUser.role]);

  const ticketStakeholders = useMemo(() => {
    if (!ticket) return [];
    const directory = Array.isArray(contactsData?.directory) ? contactsData.directory : [];
    const support = contactsData?.supportContacts || settings?.supportContacts || {};
    const list = [];

    if (ticket.requesterName || ticket.requesterMobile) {
      const reqMatch = directory.find((u) => u.employeeId === ticket.requesterId);
      list.push({
        key: 'requester',
        roleLabel: 'Requester',
        name: ticket.requesterName || reqMatch?.name || ticket.requesterId,
        sub: ticket.department,
        phone: ticket.requesterMobile || reqMatch?.mobile || '',
        email: reqMatch?.email || ''
      });
    }

    const deptHod = directory.find((u) => u.role === 'HOD' && u.department === ticket.department);
    if (deptHod) {
      list.push({
        key: 'hod',
        roleLabel: 'Department HOD',
        name: deptHod.name,
        sub: deptHod.department,
        phone: deptHod.mobile,
        email: deptHod.email
      });
    }

    const facSupervisor = directory.find((u) => u.role === 'FACILITY_SUPERVISOR');
    if (support.facilityDeskPhone || support.facilityDeskEmail || facSupervisor) {
      list.push({
        key: 'facility',
        roleLabel: support.facilityDeskName || 'Facility Desk',
        name: facSupervisor?.name || 'Campus Facility Team',
        sub: ticket.facilityAction?.assignedTechnician || 'Facility Execution',
        phone: support.facilityDeskPhone || facSupervisor?.mobile || '',
        email: support.facilityDeskEmail || facSupervisor?.email || ''
      });
    }

    return list;
  }, [ticket, contactsData, settings?.supportContacts]);

  if (!ticket) return null;

  const isHodForThisTicket =
    currentUser.role === 'HOD' && currentUser.department === ticket.department;
  const canHodAct = isHodForThisTicket || currentUser.role === 'ADMIN';
  const isPrincipal = currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';
  const isFacilitySupervisor =
    currentUser.role === 'FACILITY_SUPERVISOR' || currentUser.role === 'ADMIN';
  const canVerifySatisfaction =
    ticket.status === 'Resolved' &&
    (ticket.requesterId === currentUser.employeeId || currentUser.role === 'ADMIN');
  const canAccountsOrDisburse =
    ['ACCOUNTS', 'PRINCIPAL', 'ADMIN'].includes(currentUser.role) &&
    ['HOD Approved - Sent to Facility', 'Direct Request to Facility', 'Work in Progress', 'Resolved'].includes(
      ticket.status
    );
  const canStaffResubmit =
    String(ticket.status || '').startsWith('Rejected') &&
    ticket.requesterId === currentUser.employeeId &&
    Boolean(onResubmitDraft);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1320, margin: '0 auto' }}>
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
          {canStaffResubmit && (
            <button
              type="button"
              className="btn small secondary"
              onClick={() => onResubmitDraft(ticket)}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Edit &amp; Resubmit
            </button>
          )}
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

      {/* Responsive 2-Column Split: Official Form Left + Sticky Actions & Timeline Right */}
      <div className="detail-split-grid">
        {/* LEFT: Official A4 Form + Attached Photos */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 16 }}>
            <div
              className="no-print"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                gap: 10
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)', letterSpacing: '0.04em' }}>
                OFFICIAL REQUISITION FORM
              </span>
              <button type="button" className="btn small secondary" onClick={handleSavePdf}>
                <FileDown size={13} aria-hidden="true" />
                Save PDF
              </button>
            </div>

            <div ref={slipContainerRef} className="slip-scroll-wrap">
              <AtriaFormSlip data={ticket} settings={settings} />
            </div>
          </div>

          {Array.isArray(ticket.attachments) && ticket.attachments.length > 0 && (
            <div className="card no-print">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <ImageIcon size={16} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>
                  Attached Photo Evidence ({ticket.attachments.length})
                </h3>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                {ticket.attachments.map((att, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--line)',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      background: 'var(--surface-subtle)'
                    }}
                  >
                    <img
                      src={att.dataUrl}
                      alt={att.name || `Evidence ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: 180, objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ padding: '6px 10px', fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>
                      {att.name || `Attachment ${idx + 1}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT STICKY: Stage Stepper + Role Controls + Timeline */}
        <div className="detail-sticky-aside no-print">
          {/* Workflow Stage Strip */}
          <div className="card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink)', marginBottom: 10 }}>
              Workflow Progress
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-subtle)',
                  border: '1.5px solid var(--primary)'
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)' }}>STEP 1</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Requisition</div>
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
                    ? 'Pending'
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
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Facility</div>
                <div style={{ fontSize: 11, color: stepLevel >= 3 ? 'var(--secondary)' : 'var(--muted)', marginTop: 2 }}>
                  {ticket.status === 'Work in Progress'
                    ? 'In Progress'
                    : stepLevel >= 4
                    ? 'Executed'
                    : 'Pending'}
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
                  {ticket.verificationAction?.rating || (stepLevel === 4 ? 'Completed' : 'Pending')}
                </div>
              </div>
            </div>
          </div>

          {/* HOD Authorization Panel */}
          {ticket.status === 'Submitted to HOD' && canHodAct && (
            <div
              className="card"
              style={{
                border: '1.5px solid rgba(109, 40, 217, 0.35)',
                background: 'var(--primary-soft)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Building2 size={18} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                  HOD Authorization
                </h3>
              </div>

              {!showRejectForm ? (
                <div>
                  <div style={{ marginBottom: 12 }}>
                    <span className="form-label">Routing Destination</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: 10,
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
                          <strong style={{ fontSize: 12.5, display: 'block', color: 'var(--ink)' }}>
                            Send to Facility Supervisor
                          </strong>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                            Direct repair &amp; routine maintenance
                          </span>
                        </div>
                      </label>

                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: 10,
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
                          <strong style={{ fontSize: 12.5, display: 'block', color: 'var(--ink)' }}>
                            Forward to Principal
                          </strong>
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                            Requires Principal sanction &amp; budget approval
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <label htmlFor="hod-remarks" className="form-label">HOD Remarks (Optional)</label>
                    <input
                      id="hod-remarks"
                      type="text"
                      className="input"
                      value={hodRemarks}
                      onChange={(e) => setHodRemarks(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setShowRejectForm(true)}
                      disabled={busy}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, fontSize: 12 }}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="btn small"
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
                  <div style={{ marginBottom: 12 }}>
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
                      Back
                    </button>
                    <button
                      type="button"
                      className="btn small danger"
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

          {/* Principal Sanction Panel */}
          {ticket.status === 'HOD Approved - Sent to Principal' && isPrincipal && (
            <div
              className="card"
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
                  <div style={{ marginBottom: 12 }}>
                    <label htmlFor="prn-remarks" className="form-label">Principal Remark (Optional)</label>
                    <input
                      id="prn-remarks"
                      type="text"
                      className="input"
                      value={principalRemarks}
                      onChange={(e) => setPrincipalRemarks(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setShowPrincipalReject(true)}
                      disabled={busy}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontWeight: 700, fontSize: 12 }}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="btn small"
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
                      {busy ? 'Sanctioning...' : 'Sanction to Facility'}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ marginBottom: 12 }}>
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
                      className="btn small danger"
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

          {/* Facility Execution Panel */}
          {isFacilitySupervisor &&
            (ticket.status === 'HOD Approved - Sent to Facility' ||
              ticket.status === 'Direct Request to Facility' ||
              ticket.status === 'Work in Progress') && (
              <div
                className="card"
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <label htmlFor="fac-tech-sel" className="form-label">Select Campus Technician / Crew</label>
                      <select
                        id="fac-tech-sel"
                        className="input"
                        value={technicians.includes(technicianName) ? technicianName : '__CUSTOM__'}
                        onChange={(e) => {
                          if (e.target.value !== '__CUSTOM__') setTechnicianName(e.target.value);
                          else setTechnicianName('');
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
                    {!technicians.includes(technicianName) && (
                      <div>
                        <label htmlFor="fac-tech-custom" className="form-label">Custom Technician Name</label>
                        <input
                          id="fac-tech-custom"
                          type="text"
                          className="input"
                          value={technicianName}
                          onChange={(e) => setTechnicianName(e.target.value)}
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="fac-approx-cost" className="form-label">Approximate Cost (Rs., Optional)</label>
                      <input
                        id="fac-approx-cost"
                        type="text"
                        className="input tabular-nums"
                        value={approxCost}
                        onChange={(e) => setApproxCost(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn small"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          onFacilityStatus(ticket.id, {
                            status: 'Work in Progress',
                            assignedTechnician: technicianName.trim(),
                            approximateCost: approxCost.trim()
                          })
                        )
                      }
                    >
                      <Play size={14} aria-hidden="true" />
                      {busy ? 'Updating...' : 'Mark Work in Progress'}
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 12, color: '#0369a1', fontWeight: 700 }}>
                      Work in Progress · Started {ticket.facilityAction?.startedAt || 'Today'}
                    </div>
                    <div>
                      <label htmlFor="fac-res-cost" className="form-label">Final / Approximate Cost (Rs.)</label>
                      <input
                        id="fac-res-cost"
                        type="text"
                        className="input tabular-nums"
                        value={approxCost}
                        onChange={(e) => setApproxCost(e.target.value)}
                      />
                    </div>
                    <div className="grid-2-col">
                      <div>
                        <label htmlFor="fac-voucher-no" className="form-label">Cash Receipt / Voucher No.</label>
                        <input
                          id="fac-voucher-no"
                          type="text"
                          className="input mono"
                          value={voucherNo}
                          onChange={(e) => setVoucherNo(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="fac-voucher-dt" className="form-label">Voucher Date</label>
                        <input
                          id="fac-voucher-dt"
                          type="date"
                          className="input tabular-nums"
                          value={voucherDate}
                          onChange={(e) => setVoucherDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="fac-notes" className="form-label">Resolution Notes</label>
                      <textarea
                        id="fac-notes"
                        className="input"
                        rows={2}
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn small green"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          onFacilityStatus(ticket.id, {
                            status: 'Resolved',
                            approximateCost: approxCost.trim(),
                            voucherNo: voucherNo.trim(),
                            voucherDate: voucherNo.trim() ? voucherDate : '',
                            resolutionNotes: resolutionNotes.trim()
                          })
                        )
                      }
                    >
                      <Check size={14} aria-hidden="true" />
                      {busy ? 'Resolving...' : 'Mark Work Resolved'}
                    </button>
                  </div>
                )}
              </div>
            )}

          {/* Staff / Requester Satisfaction Verification Sign-off */}
          {canVerifySatisfaction && !ticket.verificationAction?.rating && onVerifyTicket && (
            <div
              className="card"
              style={{
                border: '1.5px solid rgba(21, 128, 61, 0.35)',
                background: 'rgba(21, 128, 61, 0.06)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <CheckCircle2 size={17} style={{ color: '#15803d' }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: 'var(--ink)' }}>
                  Requester Verification Sign-off
                </h3>
              </div>
              <div style={{ marginBottom: 10 }}>
                <label htmlFor="verify-notes" className="form-label">Verification Feedback (Optional)</label>
                <input
                  id="verify-notes"
                  type="text"
                  className="input"
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn small green"
                  style={{ flex: 1 }}
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onVerifyTicket(ticket.id, {
                        rating: 'Satisfactory',
                        remarks: verifyNotes.trim()
                      })
                    )
                  }
                >
                  <Check size={13} aria-hidden="true" />
                  Satisfactory
                </button>
                <button
                  type="button"
                  className="btn small danger"
                  style={{ flex: 1 }}
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onVerifyTicket(ticket.id, {
                        rating: 'Not Satisfactory',
                        remarks: verifyNotes.trim()
                      })
                    )
                  }
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Not Satisfactory
                </button>
              </div>
            </div>
          )}

          {/* Accounts Section Bill Verification & Principal Disbursement */}
          {canAccountsOrDisburse && onAccountsDisbursement && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <ReceiptText size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  Accounts &amp; Disbursement Ledger
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--line)',
                    background: 'var(--surface-subtle)',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={verifyBillCheck}
                    onChange={(e) => setVerifyBillCheck(e.target.checked)}
                  />
                  <span>Mark Bill Verified by Account Section</span>
                </label>

                {verifyBillCheck && (
                  <div>
                    <label htmlFor="acct-bill-note" className="form-label">Accounts Bill Verification Note</label>
                    <input
                      id="acct-bill-note"
                      type="text"
                      className="input"
                      value={billNote}
                      onChange={(e) => setBillNote(e.target.value)}
                    />
                  </div>
                )}

                <div className="grid-2-col">
                  <div>
                    <label htmlFor="disb-amount" className="form-label">Disbursed Amount (Rs.)</label>
                    <input
                      id="disb-amount"
                      type="text"
                      className="input tabular-nums"
                      value={disbAmount}
                      onChange={(e) => setDisbAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="disb-ref" className="form-label">Cash / Cheque No.</label>
                    <input
                      id="disb-ref"
                      type="text"
                      className="input mono"
                      value={disbRef}
                      onChange={(e) => setDisbRef(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2-col">
                  <div>
                    <label htmlFor="disb-date" className="form-label">Disbursement Date</label>
                    <input
                      id="disb-date"
                      type="date"
                      className="input tabular-nums"
                      value={disbDate}
                      onChange={(e) => setDisbDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="disb-recipient" className="form-label">Recipient Signature</label>
                    <input
                      id="disb-recipient"
                      type="text"
                      className="input"
                      value={disbRecipient}
                      onChange={(e) => setDisbRecipient(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn small secondary"
                  disabled={busy}
                  onClick={() => {
                    const hasDisb = Boolean(disbAmount.trim() || disbRef.trim() || disbRecipient.trim());
                    if (!verifyBillCheck && !hasDisb) {
                      setActionError('Select bill verification or enter disbursement details.');
                      return;
                    }
                    runAction(() =>
                      onAccountsDisbursement(ticket.id, {
                        verifyBill: verifyBillCheck,
                        billNote: billNote.trim(),
                        disbursedAmount: disbAmount.trim(),
                        chequeOrCashNo: disbRef.trim(),
                        disbursementDate: disbDate,
                        recipientSign: disbRecipient.trim()
                      })
                    );
                  }}
                >
                  <Check size={13} aria-hidden="true" />
                  {busy ? 'Saving...' : 'Save Accounts / Disbursement'}
                </button>
              </div>
            </div>
          )}

          {/* Direct Stakeholder Contacts for This Requisition */}
          {ticketStakeholders.length > 0 && (
            <div className="card">
              <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)', marginBottom: 10 }}>
                Ticket Escalation Contacts
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ticketStakeholders.map((person) => {
                  const telHref = sanitizeTel(person.phone);
                  const mailHref = sanitizeMailto(person.email);
                  return (
                    <div
                      key={person.key}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'var(--surface-subtle)',
                        border: '1px solid var(--line)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink)' }}>{person.name}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>{person.roleLabel}</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{person.sub}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {telHref && (
                          <a href={telHref} className="btn small secondary" style={{ fontSize: 11.5 }}>
                            <Phone size={12} aria-hidden="true" />
                            <span className="tabular-nums">{person.phone}</span>
                          </a>
                        )}
                        {mailHref && (
                          <a href={mailHref} className="btn small secondary" style={{ fontSize: 11.5 }}>
                            <Mail size={12} aria-hidden="true" />
                            <span>{person.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Audit Timeline */}
          <div className="card">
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
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--surface-subtle)',
                    border: '1px solid var(--line)',
                    fontSize: 12
                  }}
                >
                  <Clock size={14} style={{ color: 'var(--muted)', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, gap: 8 }}>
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
      </div>
    </div>
  );
}
