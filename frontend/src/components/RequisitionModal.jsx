import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Plus, Trash2, X } from 'lucide-react';
import { DEPARTMENTS, FACILITY_CATEGORIES, PRIORITIES } from '../data/initialData';
import AtriaFormSlip from './AtriaFormSlip';
import ModalShell from './ModalShell';

const EASE_OUT = [0.23, 1, 0.32, 1];

export default function RequisitionModal({ currentUser, onClose, onSubmit }) {
  const isPrincipal = currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';

  const [step, setStep] = useState('EDIT');
  const [department, setDepartment] = useState(
    isPrincipal ? 'Administration & Central Library' : currentUser.department || DEPARTMENTS[0]
  );
  const [category, setCategory] = useState(FACILITY_CATEGORIES[0]);
  const [priority, setPriority] = useState('Normal');
  const [mobile, setMobile] = useState(currentUser.mobile || '');
  const [signature, setSignature] = useState(currentUser.name || '');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [draftMeta] = useState(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    return {
      todayStr,
      raisedAt: `${todayStr} ${nowTime}`
    };
  });

  const [items, setItems] = useState([
    {
      sn: 1,
      particulars: '',
      issue: '',
      location: '',
      qty: '1',
      remarks: ''
    }
  ]);

  const deptPrefix = department.split(' ')[0].replace(/[^A-Za-z]/g, '') || 'GEN';
  const previewRef = `Atria/${deptPrefix}/2026-27/NEW`;

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        sn: prev.length + 1,
        particulars: '',
        issue: '',
        location: '',
        qty: '1',
        remarks: ''
      }
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length === 1) return;
    setItems((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((it, idx) => ({ ...it, sn: idx + 1 }))
    );
  };

  const validItems = items.filter(
    (it) => it.particulars.trim() && it.issue.trim() && it.location.trim()
  );

  const previewTicketData = {
    refNo: previewRef,
    date: draftMeta.todayStr,
    raisedAt: draftMeta.raisedAt,
    department,
    category,
    priority,
    requesterId: currentUser.employeeId,
    requesterName: currentUser.name,
    requesterSignature: signature.trim() || currentUser.name,
    requesterMobile: mobile.trim(),
    items: validItems,
    hodAction: null,
    principalAction: isPrincipal
      ? {
          approved: true,
          date: draftMeta.raisedAt,
          principalName: currentUser.name,
          remarks: 'Executive Direct Order dispatched to Facility Supervisor'
        }
      : null,
    facilityAction: null
  };

  const handleGoToPreview = (e) => {
    e.preventDefault();
    setFormError('');

    if (validItems.length === 0) {
      setFormError('Please enter particulars, nature of the issue, and location for at least one item.');
      return;
    }

    if (!mobile.trim()) {
      setFormError('Contact mobile number is required.');
      return;
    }

    setStep('PREVIEW');
  };

  const handleFinalSubmit = async () => {
    setFormError('');
    setSubmitting(true);
    try {
      await onSubmit({
        department,
        category,
        priority,
        requesterMobile: mobile.trim(),
        requesterSignature: signature.trim() || currentUser.name,
        items: validItems
      });
    } catch (err) {
      setFormError(err.message || 'Submission failed.');
      setStep('EDIT');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} labelledBy="req-modal-title" maxWidth={880}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>
            {step === 'EDIT' ? 'STEP 1 OF 2 · FILL REQUISITION' : 'STEP 2 OF 2 · OFFICIAL FORM PREVIEW'}
          </div>
          <h2 id="req-modal-title" style={{ margin: '4px 0 0', fontSize: 19, fontWeight: 800 }}>
            {step === 'PREVIEW'
              ? 'Review Exact Requisition Form Before Submission'
              : isPrincipal
              ? 'Raise Direct Facility Work Order'
              : 'Raise Maintenance Requisition'}
          </h2>
        </div>
        <button type="button" className="btn small secondary" onClick={onClose} aria-label="Close Requisition Modal">
          <X size={14} aria-hidden="true" />
          Close
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 'EDIT' ? (
          <motion.form
            key="edit-step"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            onSubmit={handleGoToPreview}
          >
            {formError && (
              <div
                role="alert"
                aria-live="polite"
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
                {formError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
              <div>
                <label htmlFor="req-dept" className="form-label">Department / Section</label>
                {isPrincipal ? (
                  <select
                    id="req-dept"
                    className="input"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    required
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="req-dept"
                    type="text"
                    className="input"
                    value={department}
                    readOnly
                    style={{ background: '#f8fafc', fontWeight: 700 }}
                  />
                )}
              </div>

              <div>
                <label htmlFor="req-cat" className="form-label">Facility Category</label>
                <select
                  id="req-cat"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  {FACILITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="form-label">Requirement</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {PRIORITIES.map((p) => {
                    const isSel = priority === p;
                    const color = p === 'Urgency' ? '#dc2626' : p === 'Priority' ? '#b45309' : '#0369a1';
                    return (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => setPriority(p)}
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 9,
                          border: `1.5px solid ${isSel ? color : '#cbd5e1'}`,
                          background: isSel ? color : '#ffffff',
                          color: isSel ? '#ffffff' : '#334155',
                          fontWeight: 700,
                          fontSize: 12
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="req-mobile" className="form-label">Mobile Number</label>
                <input
                  id="req-mobile"
                  type="tel"
                  className="input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="req-sig" className="form-label">Ticket Raiser Signature / Name</label>
                <input
                  id="req-sig"
                  type="text"
                  className="input"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Tabulated Items */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="form-label" style={{ margin: 0 }}>
                  Tabulated Facility Items
                </span>
                <button
                  type="button"
                  className="btn small secondary"
                  onClick={addItemRow}
                >
                  <Plus size={13} aria-hidden="true" />
                  Add Row
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--line)',
                      borderRadius: 12,
                      padding: 14,
                      background: '#f8fafc'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--primary)' }} className="tabular-nums">
                        Row #{it.sn}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          aria-label={`Remove row ${it.sn}`}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#dc2626',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 0.8fr', gap: 10, marginBottom: 10 }}>
                      <div>
                        <label htmlFor={`item-part-${idx}`} className="form-label">Particulars</label>
                        <input
                          id={`item-part-${idx}`}
                          type="text"
                          className="input"
                          value={it.particulars}
                          onChange={(e) => handleItemChange(idx, 'particulars', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`item-loc-${idx}`} className="form-label">Location</label>
                        <input
                          id={`item-loc-${idx}`}
                          type="text"
                          className="input"
                          value={it.location}
                          onChange={(e) => handleItemChange(idx, 'location', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`item-qty-${idx}`} className="form-label">Qty</label>
                        <input
                          id={`item-qty-${idx}`}
                          type="text"
                          className="input tabular-nums"
                          value={it.qty}
                          onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                      <div>
                        <label htmlFor={`item-issue-${idx}`} className="form-label">Nature of the Issue</label>
                        <input
                          id={`item-issue-${idx}`}
                          type="text"
                          className="input"
                          value={it.issue}
                          onChange={(e) => handleItemChange(idx, 'issue', e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`item-rem-${idx}`} className="form-label">Remarks (Optional)</label>
                        <input
                          id={`item-rem-${idx}`}
                          type="text"
                          className="input"
                          value={it.remarks}
                          onChange={(e) => handleItemChange(idx, 'remarks', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
              <button type="button" className="btn secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Preview Exact Form
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="preview-step"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <div style={{ marginBottom: 18 }}>
              <AtriaFormSlip data={previewTicketData} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn secondary" onClick={() => setStep('EDIT')} disabled={submitting}>
                <ArrowLeft size={14} aria-hidden="true" />
                Back to Edit
              </button>
              <button type="button" className="btn" onClick={handleFinalSubmit} disabled={submitting}>
                {submitting
                  ? 'Submitting...'
                  : isPrincipal
                  ? 'Confirm & Dispatch to Facility Supervisor'
                  : 'Confirm & Submit to HOD'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalShell>
  );
}
