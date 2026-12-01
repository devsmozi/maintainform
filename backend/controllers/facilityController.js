import {
  FACILITY_CATEGORIES,
  PRIORITIES,
  appendAuditLog,
  formatStamp,
  readStore,
  writeStore
} from '../store/db.js';

export async function listSchedules(_req, res) {
  const store = await readStore();
  return res.json({
    success: true,
    schedules: store.preventiveSchedules
  });
}

export async function createSchedule(req, res) {
  const {
    title,
    department,
    category,
    location,
    cadenceDays,
    assignedTechnician,
    nextDueDate
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  const cleanLocation = String(location || '').trim();
  const days = Math.max(1, Math.min(365, parseInt(cadenceDays, 10) || 30));

  if (!cleanTitle || !cleanLocation) {
    return res.status(400).json({
      success: false,
      message: 'Asset / Task Title and Campus Location are required.'
    });
  }

  const store = await readStore();
  const cleanDept = store.settings.departments.includes(department)
    ? department
    : store.settings.departments[0];
  const cleanCat = store.settings.categories.includes(category)
    ? category
    : store.settings.categories[0] || FACILITY_CATEGORIES[0];

  const due =
    String(nextDueDate || '').trim() ||
    new Date(Date.now() + days * 86400000).toISOString().split('T')[0];

  const schedule = {
    id: `PM-${Date.now().toString(36).toUpperCase()}`,
    title: cleanTitle,
    department: cleanDept,
    category: cleanCat,
    location: cleanLocation,
    cadenceDays: days,
    assignedTechnician: String(assignedTechnician || '').trim() || store.settings.technicians[0] || 'Estate Maintenance Team',
    nextDueDate: due,
    lastRunAt: '',
    createdBy: req.user.name
  };

  store.preventiveSchedules = [schedule, ...store.preventiveSchedules];
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Added Preventive Maintenance Schedule',
    target: schedule.id,
    detail: `${cleanTitle} (${cleanLocation}) every ${days}d`
  });
  await writeStore(store);

  return res.status(201).json({
    success: true,
    schedule
  });
}

export async function triggerSchedule(req, res) {
  const { id } = req.params;
  const store = await readStore();
  const idx = store.preventiveSchedules.findIndex((s) => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Preventive schedule not found.' });
  }

  const sched = store.preventiveSchedules[idx];
  const { date, raisedAt, isoAt } = formatStamp();
  const year = new Date().getFullYear();

  const existingSeqs = store.tickets
    .map((t) => {
      const m = String(t.id || '').match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const nextSeq = Math.max(100, ...existingSeqs) + 1;

  const deptPrefix = sched.department.split(' ')[0].replace(/[^A-Za-z]/g, '') || 'PM';
  const refPrefix = store.settings.referencePrefix || 'Atria';
  const academicYear = store.settings.academicYear || '2026-27';
  const ticketId = `ATR-${year}-${nextSeq}`;
  const refNo = `${refPrefix}/${deptPrefix}/${academicYear}/${nextSeq}`;

  const ticket = {
    id: ticketId,
    refNo,
    date,
    raisedAt,
    createdAtIso: isoAt,
    department: sched.department,
    category: sched.category,
    priority: PRIORITIES[0],
    requesterId: req.user.employeeId,
    requesterName: `${req.user.name} (Scheduled PM)`,
    requesterSignature: req.user.name,
    requesterMobile: req.user.mobile || 'Campus Facility Desk',
    items: [
      {
        sn: 1,
        particulars: sched.title,
        issue: `Preventive Maintenance (${sched.cadenceDays}-day cycle)`,
        location: sched.location,
        qty: '1',
        remarks: `Schedule ${sched.id}`
      }
    ],
    attachments: [],
    status: 'Direct Request to Facility',
    hodAction: null,
    principalAction: {
      approved: true,
      date: raisedAt,
      principalName: 'Standing Preventive Schedule',
      remarks: `Auto-dispatched preventive maintenance cycle (${sched.cadenceDays} days)`
    },
    facilityAction: {
      status: 'Queued',
      assignedTechnician: sched.assignedTechnician,
      startedAt: '',
      resolvedAt: '',
      approximateCost: '',
      voucherNo: '',
      voucherDate: '',
      resolutionNotes: ''
    },
    verificationAction: null,
    accountsAction: null,
    disbursementAction: null,
    timeline: [
      {
        at: raisedAt,
        isoAt,
        by: req.user.name,
        role: req.user.role,
        action: 'Preventive Work Order Generated',
        notes: `Triggered from schedule "${sched.title}" (${sched.location})`
      }
    ]
  };

  const nextDue = new Date(Date.now() + sched.cadenceDays * 86400000).toISOString().split('T')[0];
  store.preventiveSchedules[idx] = {
    ...sched,
    lastRunAt: date,
    nextDueDate: nextDue
  };
  store.tickets.unshift(ticket);
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Triggered Preventive Work Order',
    target: ticketId,
    detail: `${sched.title} · Next due ${nextDue}`
  });
  await writeStore(store);

  return res.status(201).json({
    success: true,
    ticket,
    schedule: store.preventiveSchedules[idx]
  });
}

export async function deleteSchedule(req, res) {
  const { id } = req.params;
  const store = await readStore();
  const next = store.preventiveSchedules.filter((s) => s.id !== id);
  if (next.length === store.preventiveSchedules.length) {
    return res.status(404).json({ success: false, message: 'Schedule not found.' });
  }
  store.preventiveSchedules = next;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Deleted Preventive Schedule',
    target: id,
    detail: 'Removed recurring maintenance task'
  });
  await writeStore(store);
  return res.json({ success: true });
}
