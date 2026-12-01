import {
  VALID_ROLES,
  appendAuditLog,
  hashPassword,
  publicSettingsView,
  readStore,
  sanitizeUser,
  writeStore
} from '../store/db.js';

export async function listUsers(_req, res) {
  const store = await readStore();
  return res.json({
    success: true,
    users: store.users.map(sanitizeUser)
  });
}

export async function createUser(req, res) {
  const { employeeId, name, department, role, password, mobile, email } = req.body || {};
  const normalizedId = String(employeeId || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanDept = String(department || '').trim();
  const cleanRole = String(role || '').trim().toUpperCase();
  const rawPassword = String(password || '');
  const cleanEmail = String(email || '').trim();

  if (!normalizedId || !cleanName) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and Full Name are required.'
    });
  }

  const store = await readStore();
  if (!store.settings.departments.includes(cleanDept)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid institutional department.'
    });
  }

  if (!VALID_ROLES.includes(cleanRole)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid role selected.'
    });
  }

  if (rawPassword.length < 4) {
    return res.status(400).json({
      success: false,
      message: 'Initial password must be at least 4 characters.'
    });
  }

  if (store.users.some((u) => u.employeeId.toUpperCase() === normalizedId)) {
    return res.status(409).json({
      success: false,
      message: `Employee ID ${normalizedId} already exists.`
    });
  }

  const newUser = {
    employeeId: normalizedId,
    name: cleanName,
    department: cleanDept,
    role: cleanRole,
    authorized: true,
    passwordHash: hashPassword(rawPassword),
    mobile: String(mobile || '').trim(),
    email: cleanEmail || `${normalizedId.toLowerCase().replace(/[^a-z0-9]/g, '')}@atria.edu`,
    avatarUrl: '',
    joinedDate: new Date().toISOString().split('T')[0]
  };

  store.users.unshift(newUser);
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Provisioned Account',
    target: `${cleanName} (${normalizedId})`,
    detail: `Role: ${cleanRole} · ${cleanDept}`
  });
  await writeStore(store);

  return res.status(201).json({
    success: true,
    user: sanitizeUser(newUser)
  });
}

export async function updateUser(req, res) {
  const targetId = String(req.params.employeeId || '').trim().toUpperCase();
  const { role, authorized, department, name, mobile, email, password } = req.body || {};

  const store = await readStore();
  const idx = store.users.findIndex((u) => u.employeeId.toUpperCase() === targetId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  const current = store.users[idx];

  if (role !== undefined && !VALID_ROLES.includes(String(role).toUpperCase())) {
    return res.status(400).json({ success: false, message: 'Invalid role specified.' });
  }

  if (department !== undefined && !store.settings.departments.includes(String(department).trim())) {
    return res.status(400).json({ success: false, message: 'Invalid department specified.' });
  }

  if (password !== undefined && String(password).length < 4) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 4 characters.'
    });
  }

  const updated = {
    ...current,
    ...(role !== undefined ? { role: String(role).toUpperCase() } : {}),
    ...(typeof authorized === 'boolean' ? { authorized } : {}),
    ...(department !== undefined ? { department: String(department).trim() } : {}),
    ...(name !== undefined ? { name: String(name).trim() } : {}),
    ...(mobile !== undefined ? { mobile: String(mobile).trim() } : {}),
    ...(email !== undefined ? { email: String(email).trim() } : {}),
    ...(password !== undefined ? { passwordHash: hashPassword(password) } : {})
  };

  store.users[idx] = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Updated User Account',
    target: `${updated.name} (${updated.employeeId})`,
    detail: `Role: ${updated.role} · Access: ${updated.authorized ? 'Authorized' : 'Suspended'}${password ? ' · Password Reset' : ''}`
  });
  await writeStore(store);

  return res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}

export async function deleteUser(req, res) {
  const targetId = String(req.params.employeeId || '').trim().toUpperCase();
  if (targetId === req.user.employeeId.toUpperCase()) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete the currently signed-in account.'
    });
  }

  const store = await readStore();
  const target = store.users.find((u) => u.employeeId.toUpperCase() === targetId);
  if (!target) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  store.users = store.users.filter((u) => u.employeeId.toUpperCase() !== targetId);
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Deleted User Account',
    target: `${target.name} (${target.employeeId})`,
    detail: `Role was ${target.role}`
  });
  await writeStore(store);

  return res.json({ success: true });
}

export async function listAuditLogs(_req, res) {
  const store = await readStore();
  return res.json({
    success: true,
    logs: store.auditLogs
  });
}

export async function exportSnapshot(req, res) {
  const store = await readStore();
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Exported System Snapshot',
    target: 'JSON Backup',
    detail: `${store.tickets.length} requisitions, ${store.users.length} accounts`
  });
  await writeStore(store);

  return res.json({
    success: true,
    snapshot: {
      exportedAt: new Date().toISOString(),
      settings: publicSettingsView(store),
      users: store.users.map(sanitizeUser),
      tickets: store.tickets,
      preventiveSchedules: store.preventiveSchedules,
      auditLogs: store.auditLogs
    }
  });
}
