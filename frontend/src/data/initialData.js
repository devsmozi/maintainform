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

export const ROLES = {
  STAFF: {
    label: 'Staff / Faculty',
    badgeColor: '#0284c7'
  },
  HOD: {
    label: 'Department HOD',
    badgeColor: '#6d28d9'
  },
  PRINCIPAL: {
    label: 'Principal',
    badgeColor: '#3730a3'
  },
  FACILITY_SUPERVISOR: {
    label: 'Facility Supervisor',
    badgeColor: '#b45309'
  },
  ACCOUNTS: {
    label: 'Accounts Section',
    badgeColor: '#0f766e'
  },
  ADMIN: {
    label: 'System Admin',
    badgeColor: '#0f172a'
  }
};

export function getTicketAgeHours(ticket) {
  if (!ticket) return 0;
  const raw = ticket.createdAtIso || ticket.date;
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / (1000 * 60 * 60)));
}

export function canStaffDeleteTicket(ticket) {
  if (!ticket) return false;
  return (
    ticket.status === 'Submitted to HOD' ||
    String(ticket.status || '').startsWith('Rejected')
  );
}

export function parseCostAmount(val) {
  const num = parseFloat(String(val || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}
