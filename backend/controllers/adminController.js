import {
  DEPARTMENTS,
  VALID_ROLES,
  readStore,
  writeStore,
  sanitizeUser,
  hashPassword
} from '../store/db.js';

export function listUsers(req, res) {
  const store = readStore();
  return res.json({
    success: true,
    users: store.users.map(sanitizeUser)
  });
}

export function createUser(req, res) {
  const { employeeId, name, department, role, password, mobile } = req.body || {};
  const normalizedId = String(employeeId || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanDept = String(department || '').trim();
  const cleanRole = String(role || '').trim().toUpperCase();
  const rawPassword = String(password || '');

  if (!normalizedId || !cleanName) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and Full Name are required.'
    });
  }

  const store = readStore();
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
    email: `${normalizedId.toLowerCase().replace(/[^a-z0-9]/g, '')}@atria.edu`,
    avatarUrl: '',
    joinedDate: new Date().toISOString().split('T')[0]
  };

  store.users.unshift(newUser);
  writeStore(store);

  return res.status(201).json({
    success: true,
    user: sanitizeUser(newUser)
  });
}

export function updateUser(req, res) {
  const targetId = String(req.params.employeeId || '').trim().toUpperCase();
  const { role, authorized, department, name, mobile, password } = req.body || {};

  const store = readStore();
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
    ...(password !== undefined ? { passwordHash: hashPassword(password) } : {})
  };

  store.users[idx] = updated;
  writeStore(store);

  return res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}

export function deleteUser(req, res) {
  const targetId = String(req.params.employeeId || '').trim().toUpperCase();
  if (targetId === req.user.employeeId.toUpperCase()) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete the currently signed-in account.'
    });
  }

  const store = readStore();
  const nextUsers = store.users.filter((u) => u.employeeId.toUpperCase() !== targetId);
  if (nextUsers.length === store.users.length) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  store.users = nextUsers;
  writeStore(store);

  return res.json({ success: true });
}
