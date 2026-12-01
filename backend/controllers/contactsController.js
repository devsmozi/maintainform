import { readStore, sanitizeImageDataUrl } from '../store/db.js';

const KEY_ROLES = ['PRINCIPAL', 'FACILITY_SUPERVISOR', 'HOD', 'ACCOUNTS', 'ADMIN'];

function toDirectoryEntry(user) {
  return {
    employeeId: user.employeeId,
    name: user.name,
    role: user.role,
    department: user.department,
    mobile: String(user.mobile || '').trim(),
    email: String(user.email || '').trim(),
    avatarUrl: sanitizeImageDataUrl(user.avatarUrl)
  };
}

export async function listCampusContacts(req, res) {
  const store = await readStore();
  const caller = req.user;

  const visibleUsers = store.users
    .filter((u) => {
      if (u.authorized === false) return false;
      if (KEY_ROLES.includes(u.role)) return true;
      if (caller.role === 'HOD' && u.department === caller.department) return true;
      if (caller.role === 'ADMIN' || caller.role === 'PRINCIPAL' || caller.role === 'FACILITY_SUPERVISOR') {
        return true;
      }
      return false;
    })
    .map(toDirectoryEntry);

  const adminEntry = toDirectoryEntry(store.adminProfile);
  const directory = [adminEntry, ...visibleUsers.filter((u) => u.employeeId !== adminEntry.employeeId)];

  const roleRank = {
    FACILITY_SUPERVISOR: 1,
    HOD: 2,
    PRINCIPAL: 3,
    ACCOUNTS: 4,
    ADMIN: 5,
    STAFF: 6
  };

  directory.sort((a, b) => {
    const aSameDept = a.department === caller.department ? 0 : 1;
    const bSameDept = b.department === caller.department ? 0 : 1;
    if (aSameDept !== bSameDept) return aSameDept - bSameDept;
    const rankDiff = (roleRank[a.role] || 99) - (roleRank[b.role] || 99);
    if (rankDiff !== 0) return rankDiff;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

  return res.json({
    success: true,
    directory,
    supportContacts: store.settings.supportContacts
  });
}
