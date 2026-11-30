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

export const SYSTEM_ADMIN_SESSION = {
  employeeId: 'ATRIA-ADMIN',
  name: 'Institutional Administrator',
  department: 'Administration & Central Library',
  role: 'ADMIN',
  mobile: '',
  email: 'admin@atria.edu',
  authorized: true,
  joinedDate: new Date().toISOString().split('T')[0],
  isDirectAdmin: true
};

function ensureStoreExists() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const emptyStore = { users: [], tickets: [] };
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
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : []
    };
  } catch {
    return { users: [], tickets: [] };
  }
}

export function writeStore(nextStore) {
  ensureStoreExists();
  const payload = {
    users: Array.isArray(nextStore.users) ? nextStore.users : [],
    tickets: Array.isArray(nextStore.tickets) ? nextStore.tickets : []
  };
  const tempFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, password, ...safeUser } = user;
  return safeUser;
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
