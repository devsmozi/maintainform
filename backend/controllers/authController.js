import {
  DEPARTMENTS,
  SYSTEM_ADMIN_SESSION,
  readStore,
  writeStore,
  sanitizeUser,
  hashPassword,
  verifyPassword
} from '../store/db.js';
import {
  signSessionToken,
  setSessionCookie,
  clearSessionCookie
} from '../middleware/auth.js';

export function registerStaff(req, res) {
  const { employeeId, name, department, mobile, password } = req.body || {};
  const normalizedId = String(employeeId || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();
  const cleanDept = String(department || '').trim();
  const cleanMobile = String(mobile || '').trim();
  const rawPassword = String(password || '');

  if (!normalizedId || !cleanName) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and Full Name are required.'
    });
  }

  if (!DEPARTMENTS.includes(cleanDept)) {
    return res.status(400).json({
      success: false,
      message: 'Please select a valid institutional department.'
    });
  }

  if (!cleanMobile) {
    return res.status(400).json({
      success: false,
      message: 'Mobile number is required.'
    });
  }

  if (rawPassword.length < 4) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 4 characters.'
    });
  }

  const store = readStore();
  if (store.users.some((u) => u.employeeId.toUpperCase() === normalizedId)) {
    return res.status(409).json({
      success: false,
      message: `Employee ID ${normalizedId} is already registered.`
    });
  }

  // Self-registered accounts always start as STAFF
  const newUser = {
    employeeId: normalizedId,
    name: cleanName,
    department: cleanDept,
    role: 'STAFF',
    authorized: true,
    passwordHash: hashPassword(rawPassword),
    mobile: cleanMobile,
    email: `${normalizedId.toLowerCase().replace(/[^a-z0-9]/g, '')}@atria.edu`,
    joinedDate: new Date().toISOString().split('T')[0]
  };

  store.users.unshift(newUser);
  writeStore(store);

  return res.status(201).json({
    success: true,
    user: sanitizeUser(newUser)
  });
}

export function login(req, res) {
  const { employeeId, password } = req.body || {};
  const normalizedId = String(employeeId || '').trim().toUpperCase();
  const rawPassword = String(password || '');

  if (!normalizedId || !rawPassword) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and password are required.'
    });
  }

  const store = readStore();
  const user = store.users.find((u) => u.employeeId.toUpperCase() === normalizedId);

  if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
    return res.status(401).json({
      success: false,
      message: 'Invalid Employee ID or password. Verify your credentials or contact the Administrator.'
    });
  }

  if (user.authorized === false) {
    return res.status(403).json({
      success: false,
      message: 'Account access has been suspended by the System Administrator.'
    });
  }

  const token = signSessionToken(user);
  setSessionCookie(res, req, token);

  return res.json({
    success: true,
    token,
    user: sanitizeUser(user)
  });
}

export function openAdminPortal(req, res) {
  const adminUser = { ...SYSTEM_ADMIN_SESSION };
  const token = signSessionToken(adminUser);
  setSessionCookie(res, req, token);

  return res.json({
    success: true,
    token,
    user: adminUser
  });
}

export function logout(req, res) {
  clearSessionCookie(res, req);
  return res.json({ success: true });
}

export function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user
  });
}

export function updateProfile(req, res) {
  const { name, mobile, email, password } = req.body || {};
  const cleanName = String(name || '').trim();

  if (!cleanName) {
    return res.status(400).json({
      success: false,
      message: 'Full Name is required.'
    });
  }

  if (password !== undefined && password !== '' && String(password).length < 4) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 4 characters.'
    });
  }

  if (req.user.isDirectAdmin) {
    return res.json({
      success: true,
      user: {
        ...req.user,
        name: cleanName,
        mobile: mobile !== undefined ? String(mobile).trim() : req.user.mobile,
        email: email !== undefined ? String(email).trim() : req.user.email
      }
    });
  }

  const store = readStore();
  const idx = store.users.findIndex(
    (u) => u.employeeId.toUpperCase() === req.user.employeeId.toUpperCase()
  );

  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const existing = store.users[idx];
  const updated = {
    ...existing,
    name: cleanName,
    mobile: mobile !== undefined ? String(mobile).trim() : existing.mobile,
    email: email !== undefined ? String(email).trim() : existing.email,
    ...(password ? { passwordHash: hashPassword(password) } : {})
  };

  store.users[idx] = updated;
  writeStore(store);

  return res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}
