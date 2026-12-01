import {
  readStore,
  writeStore,
  sanitizeUser,
  sanitizeImageDataUrl,
  hashPassword,
  verifyPassword,
  appendAuditLog
} from '../store/db.js';
import {
  signSessionToken,
  setSessionCookie,
  clearSessionCookie
} from '../middleware/auth.js';

export async function registerStaff(req, res) {
  const store = await readStore();
  if (store.settings.allowStaffRegistration === false) {
    return res.status(403).json({
      success: false,
      message: 'Self-registration is currently disabled by the System Administrator.'
    });
  }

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

  if (!store.settings.departments.includes(cleanDept)) {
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

  if (store.users.some((u) => u.employeeId.toUpperCase() === normalizedId)) {
    return res.status(409).json({
      success: false,
      message: `Employee ID ${normalizedId} is already registered.`
    });
  }

  const newUser = {
    employeeId: normalizedId,
    name: cleanName,
    department: cleanDept,
    role: 'STAFF',
    authorized: true,
    passwordHash: hashPassword(rawPassword),
    mobile: cleanMobile,
    email: `${normalizedId.toLowerCase().replace(/[^a-z0-9]/g, '')}@atria.edu`,
    avatarUrl: '',
    joinedDate: new Date().toISOString().split('T')[0]
  };

  store.users.unshift(newUser);
  appendAuditLog(store, {
    actor: `${cleanName} (${normalizedId})`,
    role: 'STAFF',
    action: 'Staff Self-Registered',
    target: normalizedId,
    detail: `Department: ${cleanDept}`
  });
  await writeStore(store);

  return res.status(201).json({
    success: true,
    user: sanitizeUser(newUser)
  });
}

export async function login(req, res) {
  const { employeeId, password } = req.body || {};
  const normalizedId = String(employeeId || '').trim().toUpperCase();
  const rawPassword = String(password || '');

  if (!normalizedId || !rawPassword) {
    return res.status(400).json({
      success: false,
      message: 'Employee ID and password are required.'
    });
  }

  const store = await readStore();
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

export async function openAdminPortal(req, res) {
  const store = await readStore();
  if (store.settings.allowQuickAdminPortal === false) {
    return res.status(403).json({
      success: false,
      message: 'Quick Admin Portal entry is locked. Sign in with an Admin Employee ID & Password.'
    });
  }

  const pinHash = store.security?.adminPortalPinHash || '';
  if (pinHash) {
    const providedPin = String(req.body?.pin || '').trim();
    if (!providedPin) {
      return res.status(401).json({
        success: false,
        requiresPin: true,
        message: 'Admin Portal PIN required.'
      });
    }
    if (!verifyPassword(providedPin, pinHash)) {
      return res.status(401).json({
        success: false,
        requiresPin: true,
        message: 'Incorrect Admin Portal PIN.'
      });
    }
  }

  const adminUser = { ...store.adminProfile };
  const token = signSessionToken(adminUser);
  setSessionCookie(res, req, token);

  appendAuditLog(store, {
    actor: adminUser.name,
    role: 'ADMIN',
    action: 'Admin Portal Session Opened',
    target: adminUser.employeeId,
    detail: pinHash ? 'Verified with Admin Portal PIN' : 'Direct portal entry'
  });
  await writeStore(store);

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

export async function updateProfile(req, res) {
  const { name, mobile, email, password, avatarUrl } = req.body || {};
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

  let nextAvatar;
  if (avatarUrl !== undefined) {
    if (avatarUrl === '' || avatarUrl === null) {
      nextAvatar = '';
    } else {
      const sanitized = sanitizeImageDataUrl(avatarUrl);
      if (!sanitized) {
        return res.status(400).json({
          success: false,
          message: 'Profile image must be a valid PNG, JPEG, or WebP image under 250 KB.'
        });
      }
      nextAvatar = sanitized;
    }
  }

  const store = await readStore();

  if (req.user.isDirectAdmin) {
    const updatedAdmin = {
      ...store.adminProfile,
      name: cleanName,
      mobile: mobile !== undefined ? String(mobile).trim() : store.adminProfile.mobile,
      email: email !== undefined ? String(email).trim() : store.adminProfile.email,
      ...(nextAvatar !== undefined ? { avatarUrl: nextAvatar } : {})
    };
    store.adminProfile = updatedAdmin;
    await writeStore(store);

    return res.json({
      success: true,
      user: updatedAdmin
    });
  }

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
    ...(nextAvatar !== undefined ? { avatarUrl: nextAvatar } : {}),
    ...(password ? { passwordHash: hashPassword(password) } : {})
  };

  store.users[idx] = updated;
  await writeStore(store);

  return res.json({
    success: true,
    user: sanitizeUser(updated)
  });
}
