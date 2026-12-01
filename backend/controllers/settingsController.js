import { DEFAULT_SETTINGS, PRIORITIES, readStore, writeStore } from '../store/db.js';

export function getSettings(_req, res) {
  const store = readStore();
  return res.json({
    success: true,
    settings: store.settings
  });
}

export function updateSettings(req, res) {
  const body = req.body || {};
  const store = readStore();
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
      ? String(body.campusTagline).trim().slice(0, 40)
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
    defaultPriority: body.defaultPriority !== undefined ? body.defaultPriority : current.defaultPriority,
    departments: nextDepartments,
    categories: nextCategories
  };

  store.settings = updated;
  writeStore(store);

  return res.json({
    success: true,
    settings: store.settings
  });
}

export function resetSettings(_req, res) {
  const store = readStore();
  store.settings = {
    ...DEFAULT_SETTINGS,
    departments: [...DEFAULT_SETTINGS.departments],
    categories: [...DEFAULT_SETTINGS.categories]
  };
  writeStore(store);

  return res.json({
    success: true,
    settings: store.settings
  });
}
