import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import UserModel from '../models/User.js';
import TicketModel from '../models/Ticket.js';
import PreventiveScheduleModel from '../models/PreventiveSchedule.js';
import AuditLogModel from '../models/AuditLog.js';
import SystemConfigModel from '../models/SystemConfig.js';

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

export const DEFAULT_TECHNICIANS = [
  'Ramesh K. (Electrical Team)',
  'Suresh M. (Plumbing & Water)',
  'Anil R. (HVAC & AC)',
  'Prakash N. (IT & AV Support)',
  'Estate Civil & Carpentry Crew'
];

export const PRIORITIES = ['Normal', 'Priority', 'Urgency'];

export const VALID_ROLES = [
  'STAFF',
  'HOD',
  'PRINCIPAL',
  'FACILITY_SUPERVISOR',
  'ACCOUNTS',
  'ADMIN'
];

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

export const DEFAULT_SUPPORT_CONTACTS = {
  facilityDeskName: 'Campus Facility & Estate Desk',
  facilityDeskPhone: '',
  facilityDeskEmail: '',
  accountsDeskPhone: '',
  accountsDeskEmail: '',
  principalOfficePhone: '',
  principalOfficeEmail: '',
  emergencyPhone: '',
  campusHours: 'Mon–Sat · 8:30 AM – 5:30 PM'
};

export const DEFAULT_SETTINGS = {
  portalName: 'Atria FacilityCare',
  institutionName: 'Atria Institute of Technology',
  campusTagline: 'Hebbal, Anandanagar · Bengaluru',
  referencePrefix: 'Atria',
  academicYear: '2026-27',
  themeMode: 'light',
  accentColor: '#3730a3',
  density: 'comfortable',
  surfaceRadius: 'rounded',
  allowStaffRegistration: true,
  allowQuickAdminPortal: true,
  defaultPriority: 'Normal',
  supportContacts: { ...DEFAULT_SUPPORT_CONTACTS },
  departments: [...DEPARTMENTS],
  categories: [...FACILITY_CATEGORIES],
  technicians: [...DEFAULT_TECHNICIANS]
};

export function mergeSupportContacts(rawContacts) {
  const c = rawContacts && typeof rawContacts === 'object' ? rawContacts : {};
  const cleanStr = (val, max = 80, fallback = '') =>
    String(val ?? fallback).trim().slice(0, max);

  return {
    facilityDeskName:
      cleanStr(c.facilityDeskName, 70, DEFAULT_SUPPORT_CONTACTS.facilityDeskName) ||
      DEFAULT_SUPPORT_CONTACTS.facilityDeskName,
    facilityDeskPhone: cleanStr(c.facilityDeskPhone, 32, ''),
    facilityDeskEmail: cleanStr(c.facilityDeskEmail, 80, ''),
    accountsDeskPhone: cleanStr(c.accountsDeskPhone, 32, ''),
    accountsDeskEmail: cleanStr(c.accountsDeskEmail, 80, ''),
    principalOfficePhone: cleanStr(c.principalOfficePhone, 32, ''),
    principalOfficeEmail: cleanStr(c.principalOfficeEmail, 80, ''),
    emergencyPhone: cleanStr(c.emergencyPhone, 32, ''),
    campusHours:
      cleanStr(c.campusHours, 60, DEFAULT_SUPPORT_CONTACTS.campusHours) ||
      DEFAULT_SUPPORT_CONTACTS.campusHours
  };
}

function mergeSettings(rawSettings) {
  const s = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};
  const departments = Array.isArray(s.departments) && s.departments.length > 0
    ? s.departments.map((d) => String(d || '').trim()).filter(Boolean)
    : [...DEFAULT_SETTINGS.departments];
  const categories = Array.isArray(s.categories) && s.categories.length > 0
    ? s.categories.map((c) => String(c || '').trim()).filter(Boolean)
    : [...DEFAULT_SETTINGS.categories];
  const technicians = Array.isArray(s.technicians) && s.technicians.length > 0
    ? s.technicians.map((t) => String(t || '').trim()).filter(Boolean)
    : [...DEFAULT_SETTINGS.technicians];

  return {
    portalName: String(s.portalName || DEFAULT_SETTINGS.portalName).trim().slice(0, 60) || DEFAULT_SETTINGS.portalName,
    institutionName: String(s.institutionName || DEFAULT_SETTINGS.institutionName).trim().slice(0, 80) || DEFAULT_SETTINGS.institutionName,
    campusTagline: String(s.campusTagline || DEFAULT_SETTINGS.campusTagline).trim().slice(0, 50) || DEFAULT_SETTINGS.campusTagline,
    referencePrefix: String(s.referencePrefix || DEFAULT_SETTINGS.referencePrefix).trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16) || DEFAULT_SETTINGS.referencePrefix,
    academicYear: String(s.academicYear || DEFAULT_SETTINGS.academicYear).trim().slice(0, 16) || DEFAULT_SETTINGS.academicYear,
    themeMode: s.themeMode === 'dark' ? 'dark' : 'light',
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(s.accentColor || '')) ? String(s.accentColor) : DEFAULT_SETTINGS.accentColor,
    density: s.density === 'compact' ? 'compact' : 'comfortable',
    surfaceRadius: ['sharp', 'rounded', 'soft'].includes(s.surfaceRadius) ? s.surfaceRadius : 'rounded',
    allowStaffRegistration: typeof s.allowStaffRegistration === 'boolean' ? s.allowStaffRegistration : true,
    allowQuickAdminPortal: typeof s.allowQuickAdminPortal === 'boolean' ? s.allowQuickAdminPortal : true,
    defaultPriority: PRIORITIES.includes(s.defaultPriority) ? s.defaultPriority : 'Normal',
    supportContacts: mergeSupportContacts(s.supportContacts),
    departments,
    categories,
    technicians
  };
}

function mergeAdminProfile(rawAdmin) {
  const a = rawAdmin && typeof rawAdmin === 'object' ? rawAdmin : {};
  return {
    ...DEFAULT_ADMIN_PROFILE,
    name: String(a.name || DEFAULT_ADMIN_PROFILE.name).trim() || DEFAULT_ADMIN_PROFILE.name,
    mobile: String(a.mobile || '').trim(),
    email: String(a.email || DEFAULT_ADMIN_PROFILE.email).trim() || DEFAULT_ADMIN_PROFILE.email,
    avatarUrl: sanitizeImageDataUrl(a.avatarUrl),
    isDirectAdmin: true
  };
}

function mergeSecurity(rawSecurity) {
  const sec = rawSecurity && typeof rawSecurity === 'object' ? rawSecurity : {};
  return {
    adminPortalPinHash: typeof sec.adminPortalPinHash === 'string' ? sec.adminPortalPinHash : ''
  };
}

export function sanitizeImageDataUrl(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.length > 350000) return '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export const sanitizeAvatarUrl = sanitizeImageDataUrl;

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function stripDocMeta(doc) {
  if (!doc || typeof doc !== 'object') return doc;
  const { _id, __v, createdAt, updatedAt, ...rest } = doc;
  return rest;
}

function ensureStoreExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const emptyStore = {
      users: [],
      tickets: [],
      preventiveSchedules: [],
      auditLogs: [],
      settings: { ...DEFAULT_SETTINGS },
      adminProfile: { ...DEFAULT_ADMIN_PROFILE },
      security: { adminPortalPinHash: '' }
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(emptyStore, null, 2), 'utf-8');
  }
}

function readLocalJsonStore() {
  ensureStoreExists();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      preventiveSchedules: Array.isArray(parsed.preventiveSchedules) ? parsed.preventiveSchedules : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      settings: mergeSettings(parsed.settings),
      adminProfile: mergeAdminProfile(parsed.adminProfile),
      security: mergeSecurity(parsed.security)
    };
  } catch {
    return {
      users: [],
      tickets: [],
      preventiveSchedules: [],
      auditLogs: [],
      settings: { ...DEFAULT_SETTINGS },
      adminProfile: { ...DEFAULT_ADMIN_PROFILE },
      security: { adminPortalPinHash: '' }
    };
  }
}

async function syncCollection(Model, keyField, items) {
  const cleanItems = (Array.isArray(items) ? items : [])
    .map(stripDocMeta)
    .filter((item) => item && item[keyField]);

  const keys = cleanItems.map((item) => item[keyField]);
  if (keys.length === 0) {
    await Model.deleteMany({});
    return;
  }

  await Model.deleteMany({ [keyField]: { $nin: keys } });
  await Model.bulkWrite(
    cleanItems.map((item) => ({
      updateOne: {
        filter: { [keyField]: item[keyField] },
        update: { $set: item },
        upsert: true
      }
    })),
    { ordered: false }
  );
}

let mongoWriteQueue = Promise.resolve();

async function persistToMongo(payload) {
  await SystemConfigModel.findOneAndUpdate(
    { key: 'primary' },
    {
      $set: {
        key: 'primary',
        settings: payload.settings,
        adminProfile: payload.adminProfile,
        security: payload.security
      }
    },
    { upsert: true }
  );

  await Promise.all([
    syncCollection(UserModel, 'employeeId', payload.users),
    syncCollection(TicketModel, 'id', payload.tickets),
    syncCollection(PreventiveScheduleModel, 'id', payload.preventiveSchedules),
    syncCollection(AuditLogModel, 'id', payload.auditLogs)
  ]);
}

export async function bootstrapMongoStoreIfNeeded() {
  if (!isMongoReady()) return;

  const [existingCfg, userCount, ticketCount] = await Promise.all([
    SystemConfigModel.findOne({ key: 'primary' }).lean(),
    UserModel.countDocuments(),
    TicketModel.countDocuments()
  ]);

  if (!existingCfg && userCount === 0 && ticketCount === 0) {
    const initial = fs.existsSync(STORE_FILE)
      ? readLocalJsonStore()
      : {
          users: [],
          tickets: [],
          preventiveSchedules: [],
          auditLogs: [],
          settings: { ...DEFAULT_SETTINGS },
          adminProfile: { ...DEFAULT_ADMIN_PROFILE },
          security: { adminPortalPinHash: '' }
        };
    await persistToMongo(initial);
  } else if (!existingCfg) {
    await SystemConfigModel.findOneAndUpdate(
      { key: 'primary' },
      {
        $setOnInsert: {
          key: 'primary',
          settings: { ...DEFAULT_SETTINGS },
          adminProfile: { ...DEFAULT_ADMIN_PROFILE },
          security: { adminPortalPinHash: '' }
        }
      },
      { upsert: true }
    );
  }
}

export async function readStore() {
  if (isMongoReady()) {
    const [users, tickets, preventiveSchedules, auditLogs, cfg] = await Promise.all([
      UserModel.find().lean(),
      TicketModel.find().sort({ createdAtIso: -1 }).lean(),
      PreventiveScheduleModel.find().lean(),
      AuditLogModel.find().sort({ isoAt: -1 }).limit(250).lean(),
      SystemConfigModel.findOne({ key: 'primary' }).lean()
    ]);

    return {
      users: users.map(stripDocMeta),
      tickets: tickets.map(stripDocMeta),
      preventiveSchedules: preventiveSchedules.map(stripDocMeta),
      auditLogs: auditLogs.map(stripDocMeta),
      settings: mergeSettings(cfg?.settings),
      adminProfile: mergeAdminProfile(cfg?.adminProfile),
      security: mergeSecurity(cfg?.security)
    };
  }

  return readLocalJsonStore();
}

export async function writeStore(nextStore) {
  const payload = {
    users: Array.isArray(nextStore.users) ? nextStore.users.map(stripDocMeta) : [],
    tickets: Array.isArray(nextStore.tickets) ? nextStore.tickets.map(stripDocMeta) : [],
    preventiveSchedules: Array.isArray(nextStore.preventiveSchedules)
      ? nextStore.preventiveSchedules.map(stripDocMeta)
      : [],
    auditLogs: Array.isArray(nextStore.auditLogs)
      ? nextStore.auditLogs.slice(0, 250).map(stripDocMeta)
      : [],
    settings: mergeSettings(nextStore.settings),
    adminProfile: mergeAdminProfile(nextStore.adminProfile),
    security: mergeSecurity(nextStore.security)
  };

  if (isMongoReady()) {
    const task = mongoWriteQueue.then(() => persistToMongo(payload));
    mongoWriteQueue = task.catch(() => {});
    await task;
    return;
  }

  ensureStoreExists();
  const tempFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

export function appendAuditLog(store, { actor, role, action, target, detail }) {
  const { raisedAt } = formatStamp();
  const entry = {
    id: `AUD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    at: raisedAt,
    isoAt: new Date().toISOString(),
    actor: actor || 'System',
    role: role || 'SYSTEM',
    action: String(action || ''),
    target: String(target || ''),
    detail: String(detail || '')
  };
  store.auditLogs = [entry, ...(Array.isArray(store.auditLogs) ? store.auditLogs : [])].slice(0, 250);
  return entry;
}

export function publicSettingsView(store) {
  return {
    ...store.settings,
    adminPortalPinProtected: Boolean(store.security?.adminPortalPinHash)
  };
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, password, ...safeUser } = user;
  return {
    ...safeUser,
    avatarUrl: sanitizeImageDataUrl(safeUser.avatarUrl)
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
  return { date, raisedAt: `${date} ${time}`, isoAt: dateObj.toISOString() };
}
