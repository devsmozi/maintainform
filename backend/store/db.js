import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

export const DEPARTMENTS = [
  'Computer Science and Engineering',
  'Information Science and Engineering',
  'Electronics and Communication Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence & Machine Learning',
  'Data Science & Engineering',
  'Master of Business Administration (MBA)',
  'Master of Computer Applications (MCA)',
  'Administration & Central Library',
  'Campus Hostel & Estate Maintenance'
];

export const FACILITY_CATEGORIES = [
  'Electrical & Lighting Systems',
  'HVAC & Air Conditioning',
  'IT Hardware, Projectors & Smart Boards',
  'Plumbing & Water Supply',
  'Civil, Carpentry & Classroom Furniture',
  'Laboratory Instrumentation & Utilities',
  'Campus Safety & Fire Systems'
];

export const PRIORITIES = ['Normal', 'Priority', 'Urgency'];

export const VALID_ROLES = ['STAFF', 'HOD', 'PRINCIPAL', 'FACILITY_SUPERVISOR', 'ADMIN'];

export const DEFAULT_ADMIN_PROFILE = {
  employeeId: 'ATRIA-ADMIN',
  name: 'Institutional Administrator',
  department: 'Administration & Central Library',
  role: 'ADMIN',
  mobile: '',
  email: 'admin@atria.edu',
  avatarUrl: '',
  authorized: true,
  joinedDate: new Date().toISOString().split('T')[0],
  isDirectAdmin: true
};

export const DEFAULT_SETTINGS = {
  portalName: 'Atria FacilityCare',
  institutionName: 'Atria Institute of Technology',
  campusTagline: 'AIT Bengaluru',
  referencePrefix: 'Atria',
  academicYear: '2026-27',
  themeMode: 'light',
  accentColor: '#3730a3',
  density: 'comfortable',
  surfaceRadius: 'rounded',
  allowStaffRegistration: true,
  defaultPriority: 'Normal',
  departments: [...DEPARTMENTS],
  categories: [...FACILITY_CATEGORIES]
};

function mergeSettings(rawSettings) {
  const s = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};
  const departments = Array.isArray(s.departments) && s.departments.length > 0
    ? s.departments.map((d) => String(d || '').trim()).filter(Boolean)
    : [...DEFAULT_SETTINGS.departments];
  const categories = Array.isArray(s.categories) && s.categories.length > 0
    ? s.categories.map((c) => String(c || '').trim()).filter(Boolean)
    : [...DEFAULT_SETTINGS.categories];

  return {
    portalName: String(s.portalName || DEFAULT_SETTINGS.portalName).trim().slice(0, 60) || DEFAULT_SETTINGS.portalName,
    institutionName: String(s.institutionName || DEFAULT_SETTINGS.institutionName).trim().slice(0, 80) || DEFAULT_SETTINGS.institutionName,
    campusTagline: String(s.campusTagline || DEFAULT_SETTINGS.campusTagline).trim().slice(0, 40) || DEFAULT_SETTINGS.campusTagline,
    referencePrefix: String(s.referencePrefix || DEFAULT_SETTINGS.referencePrefix).trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16) || DEFAULT_SETTINGS.referencePrefix,
    academicYear: String(s.academicYear || DEFAULT_SETTINGS.academicYear).trim().slice(0, 16) || DEFAULT_SETTINGS.academicYear,
    themeMode: s.themeMode === 'dark' ? 'dark' : 'light',
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(s.accentColor || '')) ? String(s.accentColor) : DEFAULT_SETTINGS.accentColor,
    density: s.density === 'compact' ? 'compact' : 'comfortable',
    surfaceRadius: ['sharp', 'rounded', 'soft'].includes(s.surfaceRadius) ? s.surfaceRadius : 'rounded',
    allowStaffRegistration: typeof s.allowStaffRegistration === 'boolean' ? s.allowStaffRegistration : true,
    defaultPriority: PRIORITIES.includes(s.defaultPriority) ? s.defaultPriority : 'Normal',
    departments,
    categories
  };
}

function mergeAdminProfile(rawAdmin) {
  const a = rawAdmin && typeof rawAdmin === 'object' ? rawAdmin : {};
  return {
    ...DEFAULT_ADMIN_PROFILE,
    name: String(a.name || DEFAULT_ADMIN_PROFILE.name).trim() || DEFAULT_ADMIN_PROFILE.name,
    mobile: String(a.mobile || '').trim(),
    email: String(a.email || DEFAULT_ADMIN_PROFILE.email).trim() || DEFAULT_ADMIN_PROFILE.email,
    avatarUrl: sanitizeAvatarUrl(a.avatarUrl),
    isDirectAdmin: true
  };
}

export function sanitizeAvatarUrl(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.length > 350000) return '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function ensureStoreExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const emptyStore = {
      users: [],
      tickets: [],
      settings: { ...DEFAULT_SETTINGS },
      adminProfile: { ...DEFAULT_ADMIN_PROFILE }
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(emptyStore, null, 2), 'utf-8');
  }
}

export function readStore() {
  ensureStoreExists();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      settings: mergeSettings(parsed.settings),
      adminProfile: mergeAdminProfile(parsed.adminProfile)
    };
  } catch {
    return {
      users: [],
      tickets: [],
      settings: { ...DEFAULT_SETTINGS },
      adminProfile: { ...DEFAULT_ADMIN_PROFILE }
    };
  }
}

export function writeStore(nextStore) {
  ensureStoreExists();
  const payload = {
    users: Array.isArray(nextStore.users) ? nextStore.users : [],
    tickets: Array.isArray(nextStore.tickets) ? nextStore.tickets : [],
    settings: mergeSettings(nextStore.settings),
    adminProfile: mergeAdminProfile(nextStore.adminProfile)
  };
  const tempFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, password, ...safeUser } = user;
  return {
    ...safeUser,
    avatarUrl: sanitizeAvatarUrl(safeUser.avatarUrl)
  };
}

export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(String(plainPassword), salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function formatStamp(dateObj = new Date()) {
  const date = dateObj.toISOString().split('T')[0];
  const time = dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return { date, raisedAt: `${date} ${time}` };
}
