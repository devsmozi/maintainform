import {
  FACILITY_CATEGORIES,
  PRIORITIES,
  appendAuditLog,
  formatStamp,
  readStore,
  sanitizeImageDataUrl,
  writeStore
} from '../store/db.js';

function scopeTicketsForUser(tickets, user) {
  if (user.role === 'ADMIN' || user.role === 'PRINCIPAL') {
    return tickets;
  }
  if (user.role === 'ACCOUNTS') {
    return tickets.filter((t) =>
      [
        'HOD Approved - Sent to Facility',
        'Direct Request to Facility',
        'Work in Progress',
        'Resolved'
      ].includes(t.status)
    );
  }
  if (user.role === 'HOD') {
    return tickets.filter((t) => t.department === user.department);
  }
  if (user.role === 'FACILITY_SUPERVISOR') {
    return tickets.filter((t) =>
      [
        'HOD Approved - Sent to Facility',
        'Direct Request to Facility',
        'Work in Progress',
        'Resolved'
      ].includes(t.status)
    );
  }
  return tickets.filter((t) => t.requesterId === user.employeeId);
}

export async function listTickets(req, res) {
  const store = await readStore();
  const visible = scopeTicketsForUser(store.tickets, req.user);
  return res.json({
    success: true,
    tickets: visible
  });
}

export async function createTicket(req, res) {
  const {
    department,
    category,
    priority,
    requesterMobile,
    requesterSignature,
    items,
    attachments
  } = req.body || {};

  const isExecutive = req.user.role === 'PRINCIPAL' || req.user.role === 'ADMIN';
  const targetDepartment = isExecutive
    ? String(department || '').trim()
    : req.user.department;

  const store = await readStore();
  const activeDepartments = store.settings.departments;
  const activeCategories = store.settings.categories;

  if (!activeDepartments.includes(targetDepartment)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid department.'
    });
  }

  const cleanCategory = activeCategories.includes(category)
    ? category
    : activeCategories[0] || FACILITY_CATEGORIES[0];

  const cleanPriority = PRIORITIES.includes(priority)
    ? priority
    : store.settings.defaultPriority || 'Normal';
  const cleanMobile = String(requesterMobile || req.user.mobile || '').trim();
  const cleanSignature = String(requesterSignature || req.user.name || '').trim();

  if (!cleanMobile) {
    return res.status(400).json({
      success: false,
      message: 'Contact mobile number is required.'
    });
  }

  const normalizedItems = Array.isArray(items)
    ? items
        .map((it, idx) => ({
          sn: idx + 1,
          particulars: String(it?.particulars || '').trim(),
          issue: String(it?.issue || '').trim(),
          location: String(it?.location || '').trim(),
          qty: String(it?.qty || '1').trim() || '1',
          remarks: String(it?.remarks || '').trim()
        }))
        .filter((it) => it.particulars && it.issue && it.location)
    : [];

  if (normalizedItems.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'At least one item with particulars, nature of issue, and location is required.'
    });
  }

  const sanitizedAttachments = [];
  if (Array.isArray(attachments)) {
    for (const rawAtt of attachments.slice(0, 2)) {
      const cleanUrl = sanitizeImageDataUrl(rawAtt?.dataUrl || rawAtt);
      if (cleanUrl) {
        sanitizedAttachments.push({
          name: String(rawAtt?.name || 'Issue Photo').trim().slice(0, 60),
          dataUrl: cleanUrl
        });
      }
    }
  }

  const { date, raisedAt, isoAt } = formatStamp();
  const year = new Date().getFullYear();

  const existingSeqs = store.tickets
    .map((t) => {
      const m = String(t.id || '').match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const nextSeq = Math.max(100, ...existingSeqs) + 1;

  const deptPrefix = targetDepartment.split(' ')[0].replace(/[^A-Za-z]/g, '') || 'GEN';
  const refPrefix = store.settings.referencePrefix || 'Atria';
  const academicYear = store.settings.academicYear || '2026-27';
  const ticketId = `ATR-${year}-${nextSeq}`;
  const refNo = `${refPrefix}/${deptPrefix}/${academicYear}/${nextSeq}`;
  const initialStatus = isExecutive ? 'Direct Request to Facility' : 'Submitted to HOD';

  const newTicket = {
    id: ticketId,
    refNo,
    date,
    raisedAt,
    createdAtIso: isoAt,
    department: targetDepartment,
    category: cleanCategory,
    priority: cleanPriority,
    requesterId: req.user.employeeId,
    requesterName: req.user.name,
    requesterSignature: cleanSignature || req.user.name,
    requesterMobile: cleanMobile,
    items: normalizedItems,
    attachments: sanitizedAttachments,
    status: initialStatus,
    hodAction: null,
    principalAction: isExecutive
      ? {
          approved: true,
          date: raisedAt,
          principalName: req.user.name,
          remarks: 'Executive Direct Order dispatched to Facility Supervisor'
        }
      : null,
    facilityAction: null,
    verificationAction: null,
    accountsAction: null,
    disbursementAction: null,
    timeline: [
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: req.user.role,
        action: isExecutive
          ? 'Executive Direct Order Raised to Facility'
          : 'Requisition Submitted to HOD',
        notes: isExecutive
          ? `Direct institutional work order for ${normalizedItems[0].particulars}`
          : `Requisition submitted to ${targetDepartment} HOD for review.`
      }
    ]
  };

  store.tickets.unshift(newTicket);
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: isExecutive ? 'Issued Direct Facility Work Order' : 'Submitted Maintenance Requisition',
    target: ticketId,
    detail: `${targetDepartment} · ${normalizedItems[0].particulars}`
  });
  await writeStore(store);

  return res.status(201).json({
    success: true,
    ticket: newTicket
  });
}

export async function hodDecision(req, res) {
  const { id } = req.params;
  const { decision, forwardTo, remarks } = req.body || {};
  const cleanDecision = String(decision || '').toUpperCase();

  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) {
    return res.status(400).json({ success: false, message: 'Decision must be APPROVE or REJECT.' });
  }

  const store = await readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  if (req.user.role !== 'ADMIN' && ticket.department !== req.user.department) {
    return res.status(403).json({
      success: false,
      message: 'HOD can only act on requisitions belonging to their own department.'
    });
  }

  if (ticket.status !== 'Submitted to HOD') {
    return res.status(400).json({
      success: false,
      message: 'This requisition is not awaiting HOD review.'
    });
  }

  const { raisedAt, isoAt } = formatStamp();
  const cleanRemarks = String(remarks || '').trim();

  if (cleanDecision === 'REJECT') {
    const updated = {
      ...ticket,
      status: 'Rejected by HOD',
      hodAction: {
        approved: false,
        forwardedTo: null,
        date: raisedAt,
        hodName: req.user.name,
        remarks: cleanRemarks || 'Requisition rejected by Department HOD.'
      },
      timeline: [
        ...ticket.timeline,
        {
          at: raisedAt,
          isoAt,
          by: req.user.name,
          role: 'HOD',
          action: 'Rejected by HOD',
          notes: cleanRemarks || 'Request declined by Department HOD.'
        }
      ]
    };
    store.tickets[idx] = updated;
    appendAuditLog(store, {
      actor: req.user.name,
      role: req.user.role,
      action: 'HOD Rejected Requisition',
      target: id,
      detail: cleanRemarks || ticket.department
    });
    await writeStore(store);
    return res.json({ success: true, ticket: updated });
  }

  const route = forwardTo === 'PRINCIPAL' ? 'PRINCIPAL' : 'FACILITY_SUPERVISOR';
  const isToPrincipal = route === 'PRINCIPAL';
  const nextStatus = isToPrincipal
    ? 'HOD Approved - Sent to Principal'
    : 'HOD Approved - Sent to Facility';

  const updated = {
    ...ticket,
    status: nextStatus,
    hodAction: {
      approved: true,
      forwardedTo: route,
      date: raisedAt,
      hodName: req.user.name,
      remarks:
        cleanRemarks ||
        (isToPrincipal ? 'Forwarded for executive sanction' : 'Approved for direct facility repair')
    },
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: 'HOD',
        action: isToPrincipal
          ? 'Approved & Forwarded to Principal'
          : 'Approved & Sent to Facility Supervisor',
        notes: cleanRemarks || 'Approved through Departmental Review.'
      }
    ]
  };

  store.tickets[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: isToPrincipal ? 'HOD Forwarded to Principal' : 'HOD Approved to Facility',
    target: id,
    detail: ticket.department
  });
  await writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export async function hodBulkApprove(req, res) {
  const { ids, ticketIds, forwardTo, routeTo, remarks } = req.body || {};
  const targetIds = Array.isArray(ids) ? ids : Array.isArray(ticketIds) ? ticketIds : [];
  if (targetIds.length === 0) {
    return res.status(400).json({ success: false, message: 'Select at least one requisition to approve.' });
  }

  const dest = forwardTo || routeTo;
  const route = dest === 'PRINCIPAL' ? 'PRINCIPAL' : 'FACILITY_SUPERVISOR';
  const isToPrincipal = route === 'PRINCIPAL';
  const nextStatus = isToPrincipal
    ? 'HOD Approved - Sent to Principal'
    : 'HOD Approved - Sent to Facility';
  const cleanRemarks = String(remarks || '').trim();
  const { raisedAt, isoAt } = formatStamp();

  const store = await readStore();
  const updatedTickets = [];

  store.tickets = store.tickets.map((ticket) => {
    if (!targetIds.includes(ticket.id)) return ticket;
    if (ticket.status !== 'Submitted to HOD') return ticket;
    if (req.user.role !== 'ADMIN' && ticket.department !== req.user.department) return ticket;

    const updated = {
      ...ticket,
      status: nextStatus,
      hodAction: {
        approved: true,
        forwardedTo: route,
        date: raisedAt,
        hodName: req.user.name,
        remarks:
          cleanRemarks ||
          (isToPrincipal ? 'Bulk forwarded for executive sanction' : 'Bulk approved for facility repair')
      },
      timeline: [
        ...ticket.timeline,
        {
          at: raisedAt,
          isoAt,
          by: req.user.name,
          role: 'HOD',
          action: isToPrincipal
            ? 'Bulk Approved & Forwarded to Principal'
            : 'Bulk Approved & Sent to Facility Supervisor',
          notes: cleanRemarks || 'Batch departmental approval.'
        }
      ]
    };
    updatedTickets.push(updated);
    return updated;
  });

  if (updatedTickets.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No eligible department requisitions were pending approval.'
    });
  }

  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: `HOD Bulk Approved (${updatedTickets.length})`,
    target: updatedTickets.map((t) => t.id).join(', '),
    detail: `Routed to ${route}`
  });
  await writeStore(store);

  return res.json({
    success: true,
    approvedCount: updatedTickets.length,
    updatedTickets,
    tickets: updatedTickets
  });
}

export async function principalDecision(req, res) {
  const { id } = req.params;
  const { decision, remarks, disbursedAmount, chequeOrCashNo, disbursementDate, recipientSign } = req.body || {};
  const cleanDecision = String(decision || '').toUpperCase();

  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) {
    return res.status(400).json({ success: false, message: 'Decision must be APPROVE or REJECT.' });
  }

  const store = await readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  if (ticket.status !== 'HOD Approved - Sent to Principal') {
    return res.status(400).json({
      success: false,
      message: 'This requisition is not awaiting Principal sanction.'
    });
  }

  const { raisedAt, isoAt } = formatStamp();
  const cleanRemarks = String(remarks || '').trim();

  if (cleanDecision === 'REJECT') {
    const updated = {
      ...ticket,
      status: 'Rejected by Principal',
      principalAction: {
        approved: false,
        date: raisedAt,
        principalName: req.user.name,
        remarks: cleanRemarks || 'Declined by Principal Office.'
      },
      timeline: [
        ...ticket.timeline,
        {
          at: raisedAt,
          isoAt,
          by: req.user.name,
          role: 'PRINCIPAL',
          action: 'Rejected by Principal',
          notes: cleanRemarks || 'Executive sanction declined.'
        }
      ]
    };
    store.tickets[idx] = updated;
    appendAuditLog(store, {
      actor: req.user.name,
      role: req.user.role,
      action: 'Principal Declined Requisition',
      target: id,
      detail: cleanRemarks || ticket.department
    });
    await writeStore(store);
    return res.json({ success: true, ticket: updated });
  }

  const hasDisbursement = Boolean(
    String(disbursedAmount || '').trim() || String(chequeOrCashNo || '').trim()
  );

  const updated = {
    ...ticket,
    status: 'HOD Approved - Sent to Facility',
    principalAction: {
      approved: true,
      date: raisedAt,
      principalName: req.user.name,
      remarks: cleanRemarks || 'Executive sanction granted. Dispatched to Facility Supervisor.'
    },
    ...(hasDisbursement
      ? {
          disbursementAction: {
            amount: String(disbursedAmount || '').trim(),
            chequeOrCashNo: String(chequeOrCashNo || '').trim(),
            date: String(disbursementDate || '').trim() || raisedAt.split(' ')[0],
            recipientSign: String(recipientSign || '').trim(),
            recordedBy: req.user.name,
            recordedAt: raisedAt
          }
        }
      : {}),
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: 'PRINCIPAL',
        action: 'Principal Sanction Approved',
        notes: cleanRemarks || 'Executive sanction granted for campus maintenance.'
      }
    ]
  };

  store.tickets[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Principal Sanctioned Requisition',
    target: id,
    detail: ticket.department
  });
  await writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export async function facilityStatusUpdate(req, res) {
  const { id } = req.params;
  const {
    status,
    assignedTechnician,
    approximateCost,
    voucherNo,
    voucherDate,
    resolutionNotes
  } = req.body || {};

  if (!['Work in Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Facility status must be "Work in Progress" or "Resolved".'
    });
  }

  const store = await readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  const { raisedAt, isoAt } = formatStamp();

  if (status === 'Work in Progress') {
    if (
      ticket.status !== 'HOD Approved - Sent to Facility' &&
      ticket.status !== 'Direct Request to Facility'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Requisition must be dispatched to Facility before starting work.'
      });
    }

    const tech = String(assignedTechnician || '').trim() || 'Estate Maintenance Team';
    const cleanCost = String(approximateCost ?? ticket.facilityAction?.approximateCost ?? '').trim();

    const updated = {
      ...ticket,
      status: 'Work in Progress',
      facilityAction: {
        ...ticket.facilityAction,
        status: 'In Progress',
        startedAt: raisedAt,
        assignedTechnician: tech,
        approximateCost: cleanCost,
        voucherNo: ticket.facilityAction?.voucherNo || '',
        voucherDate: ticket.facilityAction?.voucherDate || '',
        resolutionNotes: ticket.facilityAction?.resolutionNotes || ''
      },
      timeline: [
        ...ticket.timeline,
        {
          at: raisedAt,
          isoAt,
          by: req.user.name,
          role: 'FACILITY_SUPERVISOR',
          action: 'Work in Progress',
          notes: `Technician assigned: ${tech}${cleanCost ? ` · Approx. Cost: ₹${cleanCost}` : ''}`
        }
      ]
    };
    store.tickets[idx] = updated;
    appendAuditLog(store, {
      actor: req.user.name,
      role: req.user.role,
      action: 'Facility Started Work',
      target: id,
      detail: tech
    });
    await writeStore(store);
    return res.json({ success: true, ticket: updated });
  }

  if (ticket.status !== 'Work in Progress') {
    return res.status(400).json({
      success: false,
      message: 'Work must be marked "Work in Progress" before resolving.'
    });
  }

  const notes =
    String(resolutionNotes || '').trim() ||
    'Maintenance service and testing completed satisfactorily.';
  const cleanCost = String(approximateCost ?? ticket.facilityAction?.approximateCost ?? '').trim();
  const cleanVoucherNo = String(voucherNo ?? ticket.facilityAction?.voucherNo ?? '').trim();
  const cleanVoucherDate = String(voucherDate ?? ticket.facilityAction?.voucherDate ?? '').trim();

  const updated = {
    ...ticket,
    status: 'Resolved',
    facilityAction: {
      ...ticket.facilityAction,
      status: 'Resolved',
      startedAt: ticket.facilityAction?.startedAt || raisedAt,
      resolvedAt: raisedAt,
      assignedTechnician: ticket.facilityAction?.assignedTechnician || 'Estate Maintenance Team',
      approximateCost: cleanCost,
      voucherNo: cleanVoucherNo,
      voucherDate: cleanVoucherDate,
      supervisorSignedBy: req.user.name,
      resolutionNotes: notes
    },
    verificationAction: null,
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: 'FACILITY_SUPERVISOR',
        action: 'Work Resolved',
        notes: `${notes}${cleanVoucherNo ? ` (Voucher: ${cleanVoucherNo}${cleanVoucherDate ? ` · ${cleanVoucherDate}` : ''})` : ''}`
      }
    ]
  };

  store.tickets[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Facility Resolved Work',
    target: id,
    detail: cleanVoucherNo ? `Voucher ${cleanVoucherNo}` : notes
  });
  await writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export async function verifyTicketResolution(req, res) {
  const { id } = req.params;
  const { rating, remarks } = req.body || {};
  const cleanRating = rating === 'Not Satisfactory' ? 'Not Satisfactory' : rating === 'Satisfactory' ? 'Satisfactory' : '';

  if (!cleanRating) {
    return res.status(400).json({
      success: false,
      message: 'Verification rating must be "Satisfactory" or "Not Satisfactory".'
    });
  }

  const store = await readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  if (req.user.role !== 'ADMIN' && ticket.requesterId !== req.user.employeeId) {
    return res.status(403).json({
      success: false,
      message: 'Only the ticket raiser or Administrator can sign off on resolution verification.'
    });
  }

  if (ticket.status !== 'Resolved') {
    return res.status(400).json({
      success: false,
      message: 'Work must be marked Resolved before verification sign-off.'
    });
  }

  const { raisedAt, isoAt } = formatStamp();
  const cleanRemarks = String(remarks || '').trim();
  const reopened = cleanRating === 'Not Satisfactory';

  const updated = {
    ...ticket,
    status: reopened ? 'Work in Progress' : 'Resolved',
    verificationAction: {
      rating: cleanRating,
      verifiedBy: req.user.name,
      verifiedAt: raisedAt,
      remarks: cleanRemarks || cleanRating
    },
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: req.user.role,
        action: reopened
          ? 'Requester Marked Not Satisfactory — Reopened'
          : 'Requester Verified Work Satisfactory',
        notes: cleanRemarks || `Sign-off: ${cleanRating}`
      }
    ]
  };

  store.tickets[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: reopened ? 'Reopened Unsatisfactory Work' : 'Verified Resolution Satisfactory',
    target: id,
    detail: cleanRemarks || cleanRating
  });
  await writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export async function accountsDisbursementUpdate(req, res) {
  const { id } = req.params;
  const {
    verifyBill,
    billNote,
    disbursedAmount,
    chequeOrCashNo,
    disbursementDate,
    recipientSign
  } = req.body || {};

  const store = await readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  const { raisedAt, isoAt } = formatStamp();

  let nextAccounts = ticket.accountsAction || null;
  let nextDisbursement = ticket.disbursementAction || null;
  const actionParts = [];

  if (verifyBill) {
    nextAccounts = {
      verified: true,
      verifiedBy: req.user.name,
      verifiedAt: raisedAt,
      billNote: String(billNote || '').trim() || 'Bill verified by Accounts Section'
    };
    actionParts.push('Bill verified by Account Section');
  }

  const canDisburse = ['PRINCIPAL', 'ADMIN', 'ACCOUNTS'].includes(req.user.role);
  if (
    canDisburse &&
    (String(disbursedAmount || '').trim() ||
      String(chequeOrCashNo || '').trim() ||
      String(recipientSign || '').trim())
  ) {
    nextDisbursement = {
      amount: String(disbursedAmount || '').trim(),
      chequeOrCashNo: String(chequeOrCashNo || '').trim(),
      date: String(disbursementDate || '').trim() || raisedAt.split(' ')[0],
      recipientSign: String(recipientSign || '').trim(),
      recordedBy: req.user.name,
      recordedAt: raisedAt
    };
    actionParts.push(
      `Disbursement recorded${nextDisbursement.amount ? ` (₹${nextDisbursement.amount})` : ''}`
    );
  }

  if (actionParts.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Provide bill verification or disbursement details.'
    });
  }

  const updated = {
    ...ticket,
    accountsAction: nextAccounts,
    disbursementAction: nextDisbursement,
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: req.user.role,
        action: actionParts.join(' & '),
        notes:
          nextDisbursement?.chequeOrCashNo
            ? `Ref: ${nextDisbursement.chequeOrCashNo} · Recipient: ${nextDisbursement.recipientSign || 'On file'}`
            : nextAccounts?.billNote || ''
      }
    ]
  };

  store.tickets[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: actionParts.join(' & '),
    target: id,
    detail: nextDisbursement?.amount ? `Amount: ₹${nextDisbursement.amount}` : 'Accounts verification'
  });
  await writeStore(store);

  return res.json({ success: true, ticket: updated });
}

export async function deleteTicket(req, res) {
  const { id } = req.params;
  const store = await readStore();
  const target = store.tickets.find((t) => t.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  if (req.user.role !== 'ADMIN') {
    if (target.requesterId !== req.user.employeeId) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own maintenance requisitions.'
      });
    }
    const deletableByStaff =
      target.status === 'Submitted to HOD' || String(target.status || '').startsWith('Rejected');
    if (!deletableByStaff) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a requisition after HOD approval or Facility work has begun.'
      });
    }
  }

  store.tickets = store.tickets.filter((t) => t.id !== id);
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Deleted Requisition',
    target: id,
    detail: `${target.department} (${target.status})`
  });
  await writeStore(store);
  return res.json({ success: true });
}
