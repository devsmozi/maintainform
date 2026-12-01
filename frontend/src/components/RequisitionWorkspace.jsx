import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, FileDown, ImagePlus, Plus, Printer, Trash2 } from 'lucide-react';
import { DEPARTMENTS, FACILITY_CATEGORIES, PRIORITIES } from '../data/initialData';
import AtriaFormSlip from './AtriaFormSlip';
import { printSlipElement } from '../utils/printSlip';
import { downloadRequisitionPdf } from '../utils/pdfSlip';

const EASE_OUT = [0.23, 1, 0.32, 1];

async function compressAttachment(file) {
  const rawUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read selected photo.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported image format.'));
    el.src = rawUrl;
  });

  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export default function RequisitionWorkspace({
  currentUser,
  settings,
  initialDraft = null,
  onCancel,
  onSubmit
}) {
  const isPrincipal = currentUser.role === 'PRINCIPAL' || currentUser.role === 'ADMIN';
  const activeDepartments = settings?.departments?.length ? settings.departments : DEPARTMENTS;
  const activeCategories = settings?.categories?.length ? settings.categories : FACILITY_CATEGORIES;

  const [step, setStep] = useState('EDIT');
  const [department, setDepartment] = useState(
    initialDraft?.department ||
      (isPrincipal ? activeDepartments[0] : currentUser.department || activeDepartments[0])
  );
  const [category, setCategory] = useState(
    initialDraft?.category && activeCategories.includes(initialDraft.category)
      ? initialDraft.category
      : activeCategories[0]
  );
  const [priority, setPriority] = useState(
    initialDraft?.priority || settings?.defaultPriority || 'Normal'
  );
  const [mobile, setMobile] = useState(initialDraft?.requesterMobile || currentUser.mobile || '');
  const [signature, setSignature] = useState(initialDraft?.requesterSignature || currentUser.name || '');
  const [attachments, setAttachments] = useState(
    Array.isArray(initialDraft?.attachments) ? initialDraft.attachments.slice(0, 2) : []
  );
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const slipRef = React.useRef(null);

  const [draftMeta] = useState(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return {
      todayStr,
      raisedAt: `${todayStr} ${nowTime}`
    };
  });

  const [items, setItems] = useState(() => {
    if (initialDraft?.items?.length) {
      return initialDraft.items.map((it, idx) => ({
        sn: idx + 1,
        particulars: it.particulars || '',
        issue: it.issue || '',
        location: it.location || '',
        qty: it.qty || '1',
        remarks: it.remarks || ''
      }));
    }
    return [
      {
        sn: 1,
        particulars: '',
        issue: '',
        location: '',
        qty: '1',
        remarks: ''
      }
    ];
  });

  useEffect(() => {
    setStep('EDIT');
    setFormError('');
    setDepartment(
      initialDraft?.department ||
        (isPrincipal ? activeDepartments[0] : currentUser.department || activeDepartments[0])
    );
    setCategory(
      initialDraft?.category && activeCategories.includes(initialDraft.category)
        ? initialDraft.category
        : activeCategories[0]
    );
    setPriority(initialDraft?.priority || settings?.defaultPriority || 'Normal');
    setMobile(initialDraft?.requesterMobile || currentUser.mobile || '');
    setSignature(initialDraft?.requesterSignature || currentUser.name || '');
    setAttachments(Array.isArray(initialDraft?.attachments) ? initialDraft.attachments.slice(0, 2) : []);
    setItems(
      initialDraft?.items?.length
        ? initialDraft.items.map((it, idx) => ({
            sn: idx + 1,
            particulars: it.particulars || '',
            issue: it.issue || '',
            location: it.location || '',
            qty: it.qty || '1',
            remarks: it.remarks || ''
          }))
        : [
            {
              sn: 1,
              particulars: '',
              issue: '',
              location: '',
              qty: '1',
              remarks: ''
            }
          ]
    );
  }, [initialDraft, isPrincipal, currentUser.department, currentUser.mobile, currentUser.name, settings?.defaultPriority, activeDepartments, activeCategories]);

  const deptPrefix = department.split(' ')[0].replace(/[^A-Za-z]/g, '') || 'GEN';
  const refPrefix = settings?.referencePrefix || 'Atria';
  const academicYear = settings?.academicYear || '2026-27';
  const previewRef = `${refPrefix}/${deptPrefix}/${academicYear}/NEW`;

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

  const handleAttachmentPick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setFormError('');
    try {
      const next = [...attachments];
      for (const file of files) {
        if (next.length >= 2) break;
        if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
          setFormError('Photo evidence must be PNG, JPEG, or WebP.');
          continue;
        }
        const dataUrl = await compressAttachment(file);
        if (dataUrl.length > 340000) {
          setFormError('Image exceeds 250 KB after compression.');
          continue;
        }
        next.push({ name: file.name.slice(0, 48), dataUrl });
      }
      setAttachments(next);
    } catch (err) {
      setFormError(err.message || 'Unable to attach photo.');
    }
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
    attachments,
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

    const partialIndex = items.findIndex((it) => {
      const hasAny = Boolean(it.particulars.trim() || it.issue.trim() || it.location.trim());
      const hasAll = Boolean(it.particulars.trim() && it.issue.trim() && it.location.trim());
      return hasAny && !hasAll;
    });

    if (partialIndex !== -1) {
      setFormError(`Complete particulars, issue, and location on Row #${partialIndex + 1} before previewing.`);
      return;
    }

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
        items: validItems,
        attachments
      });
    } catch (err) {
      setFormError(err.message || 'Submission failed.');
      setStep('EDIT');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 960, margin: '0 auto' }}>
      {/* Workspace Header Bar */}
      <div
        className="card no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '16px 20px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="btn small secondary" onClick={onCancel} disabled={submitting}>
            <ArrowLeft size={14} aria-hidden="true" />
            Back
          </button>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>
              {step === 'EDIT' ? 'STEP 1 OF 2 · FILL REQUISITION' : 'STEP 2 OF 2 · OFFICIAL FORM PREVIEW'}
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 800, color: 'var(--ink)' }}>
              {step === 'PREVIEW'
                ? 'Official Requisition Form Preview'
                : isPrincipal
                ? 'Direct Facility Work Order'
                : initialDraft
                ? `Edit & Resubmit Requisition (${initialDraft.id})`
                : 'New Maintenance Requisition'}
            </h2>
          </div>
        </div>

        <div style={{ display: 'inline-flex', padding: 3, background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)', gap: 2 }}>
          <span
            style={{
              padding: '5px 11px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: step === 'EDIT' ? 'var(--surface)' : 'transparent',
              color: step === 'EDIT' ? 'var(--ink)' : 'var(--muted)'
            }}
          >
            1. Details
          </span>
          <span
            style={{
              padding: '5px 11px',
              borderRadius: 7,
              fontSize: 11.5,
              fontWeight: 700,
              background: step === 'PREVIEW' ? 'var(--surface)' : 'transparent',
              color: step === 'PREVIEW' ? 'var(--ink)' : 'var(--muted)'
            }}
          >
            2. Form Preview
          </span>
        </div>
      </div>

      {/* Main Workspace Body */}
      <AnimatePresence mode="wait" initial={false}>
        {step === 'EDIT' ? (
          <motion.form
            key="edit-step"
            className="card"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 20 }}>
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
                    {activeDepartments.map((dept) => (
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
                    style={{ background: 'var(--surface-subtle)', fontWeight: 700 }}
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
                  {activeCategories.map((cat) => (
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
                          border: `1.5px solid ${isSel ? color : 'var(--input-border)'}`,
                          background: isSel ? color : 'var(--surface)',
                          color: isSel ? '#ffffff' : 'var(--ink)',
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
                <button type="button" className="btn small secondary" onClick={addItemRow}>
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
                      background: 'var(--surface-subtle)'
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

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 10 }}>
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

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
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

            {/* Optional Issue Photo Evidence */}
            <div style={{ marginBottom: 20, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
                <span className="form-label" style={{ margin: 0 }}>Photo Evidence (Optional, up to 2 photos)</span>
                {attachments.length < 2 && (
                  <label className="btn small secondary" style={{ cursor: 'pointer' }}>
                    <ImagePlus size={13} aria-hidden="true" />
                    Attach Photo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAttachmentPick}
                      style={{ display: 'none' }}
                    />
                  </label>
                )}
              </div>

              {attachments.length > 0 && (
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {attachments.map((att, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: '1px solid var(--line)',
                        borderRadius: 'var(--radius-md)',
                        padding: 6,
                        background: 'var(--surface-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8
                      }}
                    >
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        referrerPolicy="no-referrer"
                        style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <div style={{ fontSize: 11.5, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {att.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${att.name}`}
                        style={{ border: 'none', background: 'transparent', color: 'var(--danger)', padding: 4 }}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn secondary" onClick={onCancel}>
                Cancel
              </button>
              <button type="submit" className="btn">
                Preview Official Form
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="preview-step"
            className="card"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <div ref={slipRef} className="slip-scroll-wrap" style={{ marginBottom: 18 }}>
              <AtriaFormSlip data={previewTicketData} settings={settings} />
            </div>

            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn secondary" onClick={() => setStep('EDIT')} disabled={submitting}>
                <ArrowLeft size={14} aria-hidden="true" />
                Back to Edit
              </button>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => downloadRequisitionPdf(previewTicketData, settings)}
                  disabled={submitting}
                >
                  <FileDown size={14} aria-hidden="true" />
                  Save PDF
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => {
                    if (window.self !== window.top) {
                      downloadRequisitionPdf(previewTicketData, settings);
                    } else {
                      printSlipElement(slipRef.current?.querySelector('.atria-slip-sheet'), previewRef);
                    }
                  }}
                  disabled={submitting}
                >
                  <Printer size={14} aria-hidden="true" />
                  Print Preview
                </button>
                <button type="button" className="btn" onClick={handleFinalSubmit} disabled={submitting}>
                  {submitting
                    ? 'Submitting...'
                    : isPrincipal
                    ? 'Confirm & Dispatch to Facility Supervisor'
                    : 'Confirm & Submit to HOD'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
