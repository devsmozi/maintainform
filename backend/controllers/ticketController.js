import {
  DEPARTMENTS,
  FACILITY_CATEGORIES,
  PRIORITIES,
  readStore,
  writeStore,
  formatStamp
} from '../store/db.js';

function scopeTicketsForUser(tickets, user) {
  if (user.role === 'ADMIN' || user.role === 'PRINCIPAL') {
    return tickets;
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
  // STAFF sees only their own requisitions
  return tickets.filter((t) => t.requesterId === user.employeeId);
}

export function listTickets(req, res) {
  const store = readStore();
  const visible = scopeTicketsForUser(store.tickets, req.user);
  return res.json({
    success: true,
    tickets: visible
  });
}

export function createTicket(req, res) {
  const {
    department,
    category,
    priority,
    requesterMobile,
    requesterSignature,
    items
  } = req.body || {};

  const isExecutive = req.user.role === 'PRINCIPAL' || req.user.role === 'ADMIN';
  const targetDepartment = isExecutive
    ? String(department || '').trim()
    : req.user.department;

  const store = readStore();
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

  const { date, raisedAt } = formatStamp();
  const year = new Date().getFullYear();

  // Compute next sequential number cleanly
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
    department: targetDepartment,
    category: cleanCategory,
    priority: cleanPriority,
    requesterId: req.user.employeeId,
    requesterName: req.user.name,
    requesterSignature: cleanSignature || req.user.name,
    requesterMobile: cleanMobile,
    items: normalizedItems,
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
    timeline: [
      {
        at: raisedAt,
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
  writeStore(store);

  return res.status(201).json({
    success: true,
    ticket: newTicket
  });
}

export function hodDecision(req, res) {
  const { id } = req.params;
  const { decision, forwardTo, remarks } = req.body || {};
  const cleanDecision = String(decision || '').toUpperCase();

  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) {
    return res.status(400).json({ success: false, message: 'Decision must be APPROVE or REJECT.' });
  }

  const store = readStore();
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

  const { raisedAt } = formatStamp();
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
          by: req.user.name,
          role: 'HOD',
          action: 'Rejected by HOD',
          notes: cleanRemarks || 'Request declined by Department HOD.'
        }
      ]
    };
    store.tickets[idx] = updated;
    writeStore(store);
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
  writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export function principalDecision(req, res) {
  const { id } = req.params;
  const { decision, remarks } = req.body || {};
  const cleanDecision = String(decision || '').toUpperCase();

  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) {
    return res.status(400).json({ success: false, message: 'Decision must be APPROVE or REJECT.' });
  }

  const store = readStore();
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

  const { raisedAt } = formatStamp();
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
          by: req.user.name,
          role: 'PRINCIPAL',
          action: 'Rejected by Principal',
          notes: cleanRemarks || 'Executive sanction declined.'
        }
      ]
    };
    store.tickets[idx] = updated;
    writeStore(store);
    return res.json({ success: true, ticket: updated });
  }

  const updated = {
    ...ticket,
    status: 'HOD Approved - Sent to Facility',
    principalAction: {
      approved: true,
      date: raisedAt,
      principalName: req.user.name,
      remarks: cleanRemarks || 'Executive sanction granted. Dispatched to Facility Supervisor.'
    },
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        by: req.user.name,
        role: 'PRINCIPAL',
        action: 'Principal Sanction Approved',
        notes: cleanRemarks || 'Executive sanction granted for campus maintenance.'
      }
    ]
  };

  store.tickets[idx] = updated;
  writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export function facilityStatusUpdate(req, res) {
  const { id } = req.params;
  const { status, assignedTechnician, resolutionNotes } = req.body || {};

  if (!['Work in Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Facility status must be "Work in Progress" or "Resolved".'
    });
  }

  const store = readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  const ticket = store.tickets[idx];
  const { raisedAt } = formatStamp();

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
    const updated = {
      ...ticket,
      status: 'Work in Progress',
      facilityAction: {
        ...ticket.facilityAction,
        status: 'In Progress',
        startedAt: raisedAt,
        assignedTechnician: tech,
        resolutionNotes: ticket.facilityAction?.resolutionNotes || ''
      },
      timeline: [
        ...ticket.timeline,
        {
          at: raisedAt,
          by: req.user.name,
          role: 'FACILITY_SUPERVISOR',
          action: 'Work in Progress',
          notes: `Work taken up on campus. Technician assigned: ${tech}`
        }
      ]
    };
    store.tickets[idx] = updated;
    writeStore(store);
    return res.json({ success: true, ticket: updated });
  }

  // Resolving work
  if (ticket.status !== 'Work in Progress') {
    return res.status(400).json({
      success: false,
      message: 'Work must be marked "Work in Progress" before resolving.'
    });
  }

  const notes =
    String(resolutionNotes || '').trim() ||
    'Maintenance service and testing completed satisfactorily.';

  const updated = {
    ...ticket,
    status: 'Resolved',
    facilityAction: {
      ...ticket.facilityAction,
      status: 'Resolved',
      startedAt: ticket.facilityAction?.startedAt || raisedAt,
      resolvedAt: raisedAt,
      assignedTechnician: ticket.facilityAction?.assignedTechnician || 'Estate Maintenance Team',
      resolutionNotes: notes
    },
    timeline: [
      ...ticket.timeline,
      {
        at: raisedAt,
        by: req.user.name,
        role: 'FACILITY_SUPERVISOR',
        action: 'Work Resolved',
        notes
      }
    ]
  };

  store.tickets[idx] = updated;
  writeStore(store);
  return res.json({ success: true, ticket: updated });
}

export function deleteTicket(req, res) {
  const { id } = req.params;
  const store = readStore();
  const target = store.tickets.find((t) => t.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Requisition not found.' });
  }

  if (req.user.role !== 'ADMIN' && target.requesterId !== req.user.employeeId) {
    return res.status(403).json({
      success: false,
      message: 'You can only delete your own maintenance requisitions.'
    });
  }

  store.tickets = store.tickets.filter((t) => t.id !== id);
  writeStore(store);
  return res.json({ success: true });
}
