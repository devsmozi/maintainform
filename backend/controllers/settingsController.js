import {
  DEFAULT_SETTINGS,
  DEFAULT_SUPPORT_CONTACTS,
  PRIORITIES,
  appendAuditLog,
  hashPassword,
  mergeSupportContacts,
  publicSettingsView,
  readStore,
  writeStore
} from '../store/db.js';

export async function getSettings(_req, res) {
  const store = await readStore();
  return res.json({
    success: true,
    settings: publicSettingsView(store)
  });
}

export async function updateSettings(req, res) {
  const body = req.body || {};
  const store = await readStore();
  const current = store.settings;

  const nextPortalName =
    body.portalName !== undefined
      ? String(body.portalName).trim().slice(0, 60)
      : current.portalName;
  const nextInstitutionName =
    body.institutionName !== undefined
      ? String(body.institutionName).trim().slice(0, 80)
      : current.institutionName;
  const nextTagline =
    body.campusTagline !== undefined
      ? String(body.campusTagline).trim().slice(0, 50)
      : current.campusTagline;
  const nextRefPrefix =
    body.referencePrefix !== undefined
      ? String(body.referencePrefix).trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16)
      : current.referencePrefix;
  const nextAcademicYear =
    body.academicYear !== undefined
      ? String(body.academicYear).trim().slice(0, 16)
      : current.academicYear;

  if (!nextPortalName || !nextInstitutionName) {
    return res.status(400).json({
      success: false,
      message: 'Portal Name and Institution Name cannot be empty.'
    });
  }

  if (body.themeMode !== undefined && !['light', 'dark'].includes(body.themeMode)) {
    return res.status(400).json({ success: false, message: 'Invalid theme mode.' });
  }

  if (body.accentColor !== undefined && !/^#[0-9a-fA-F]{6}$/.test(String(body.accentColor))) {
    return res.status(400).json({ success: false, message: 'Accent color must be a valid 6-digit hex code.' });
  }

  if (body.density !== undefined && !['comfortable', 'compact'].includes(body.density)) {
    return res.status(400).json({ success: false, message: 'Invalid layout density.' });
  }

  if (body.surfaceRadius !== undefined && !['sharp', 'rounded', 'soft'].includes(body.surfaceRadius)) {
    return res.status(400).json({ success: false, message: 'Invalid corner radius preset.' });
  }

  if (body.defaultPriority !== undefined && !PRIORITIES.includes(body.defaultPriority)) {
    return res.status(400).json({ success: false, message: 'Invalid default priority.' });
  }

  let nextDepartments = current.departments;
  if (body.departments !== undefined) {
    if (!Array.isArray(body.departments)) {
      return res.status(400).json({ success: false, message: 'Departments must be a list.' });
    }
    const cleaned = Array.from(
      new Set(body.departments.map((d) => String(d || '').trim()).filter(Boolean))
    );
    if (cleaned.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one department is required.' });
    }
    nextDepartments = cleaned;
  }

  let nextCategories = current.categories;
  if (body.categories !== undefined) {
    if (!Array.isArray(body.categories)) {
      return res.status(400).json({ success: false, message: 'Categories must be a list.' });
    }
    const cleaned = Array.from(
      new Set(body.categories.map((c) => String(c || '').trim()).filter(Boolean))
    );
    if (cleaned.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one facility category is required.' });
    }
    nextCategories = cleaned;
  }

  let nextTechnicians = current.technicians;
  if (body.technicians !== undefined) {
    if (!Array.isArray(body.technicians)) {
      return res.status(400).json({ success: false, message: 'Technicians must be a list.' });
    }
    const cleaned = Array.from(
      new Set(body.technicians.map((t) => String(t || '').trim()).filter(Boolean))
    );
    if (cleaned.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one technician or crew entry is required.' });
    }
    nextTechnicians = cleaned;
  }

  if (body.newAdminPortalPin !== undefined && body.newAdminPortalPin !== '') {
    const cleanPin = String(body.newAdminPortalPin).trim();
    if (cleanPin.length < 4 || cleanPin.length > 16) {
      return res.status(400).json({
        success: false,
        message: 'Admin Portal PIN must be between 4 and 16 characters.'
      });
    }
    store.security.adminPortalPinHash = hashPassword(cleanPin);
  } else if (body.clearAdminPortalPin === true) {
    store.security.adminPortalPinHash = '';
  }

  const nextSupportContacts =
    body.supportContacts !== undefined
      ? mergeSupportContacts({ ...current.supportContacts, ...body.supportContacts })
      : current.supportContacts || { ...DEFAULT_SUPPORT_CONTACTS };

  const updated = {
    portalName: nextPortalName,
    institutionName: nextInstitutionName,
    campusTagline: nextTagline || DEFAULT_SETTINGS.campusTagline,
    referencePrefix: nextRefPrefix || DEFAULT_SETTINGS.referencePrefix,
    academicYear: nextAcademicYear || DEFAULT_SETTINGS.academicYear,
    themeMode: body.themeMode !== undefined ? body.themeMode : current.themeMode,
    accentColor: body.accentColor !== undefined ? body.accentColor : current.accentColor,
    density: body.density !== undefined ? body.density : current.density,
    surfaceRadius: body.surfaceRadius !== undefined ? body.surfaceRadius : current.surfaceRadius,
    allowStaffRegistration:
      typeof body.allowStaffRegistration === 'boolean'
        ? body.allowStaffRegistration
        : current.allowStaffRegistration,
    allowQuickAdminPortal:
      typeof body.allowQuickAdminPortal === 'boolean'
        ? body.allowQuickAdminPortal
        : current.allowQuickAdminPortal,
    defaultPriority: body.defaultPriority !== undefined ? body.defaultPriority : current.defaultPriority,
    supportContacts: nextSupportContacts,
    departments: nextDepartments,
    categories: nextCategories,
    technicians: nextTechnicians
  };

  store.settings = updated;
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Updated Project & UI Settings',
    target: updated.portalName,
    detail: `Theme: ${updated.themeMode}, Quick Portal: ${updated.allowQuickAdminPortal ? 'Enabled' : 'Locked'}`
  });
  await writeStore(store);

  return res.json({
    success: true,
    settings: publicSettingsView(store)
  });
}

export async function resetSettings(req, res) {
  const store = await readStore();
  store.settings = {
    ...DEFAULT_SETTINGS,
    supportContacts: { ...DEFAULT_SUPPORT_CONTACTS },
    departments: [...DEFAULT_SETTINGS.departments],
    categories: [...DEFAULT_SETTINGS.categories],
    technicians: [...DEFAULT_SETTINGS.technicians]
  };
  store.security.adminPortalPinHash = '';
  appendAuditLog(store, {
    actor: req.user.name,
    role: req.user.role,
    action: 'Reset Project Settings to Defaults',
    target: 'System Settings',
    detail: 'Factory defaults restored'
  });
  await writeStore(store);

  return res.json({
    success: true,
    settings: publicSettingsView(store)
  });
}
