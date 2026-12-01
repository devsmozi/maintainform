import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileClock,
  FileDown,
  IndianRupee,
  KeyRound,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  UserPlus,
  X
} from 'lucide-react';
import {
  DEPARTMENTS,
  FACILITY_CATEGORIES,
  ROLES,
  getTicketAgeHours,
  parseCostAmount
} from '../data/initialData';
import ModalShell from '../components/ModalShell';
import AlertConfirmDialog from '../components/AlertConfirmDialog';
import AdminSettingsView from '../components/AdminSettingsView';
import CampusContactsSection from '../components/CampusContactsSection';

function sanitizeTel(phone) {
  const digits = String(phone || '').replace(/[^+\d]/g, '');
  return digits.length >= 3 ? `tel:${digits}` : '';
}

function sanitizeMailto(email) {
  const clean = String(email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? `mailto:${clean}` : '';
}

function sanitizeAvatar(url) {
  const raw = String(url || '').trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(raw)) return raw;
  return '';
}

const VALID_ROLE_KEYS = ['STAFF', 'HOD', 'PRINCIPAL', 'FACILITY_SUPERVISOR', 'ACCOUNTS', 'ADMIN'];

const STAGE_DEFINITIONS = [
  { key: 'HOD', label: 'At HOD Review', color: '#d97706', match: (t) => t.status === 'Submitted to HOD' },
  { key: 'PRINCIPAL', label: 'At Principal Desk', color: '#6366f1', match: (t) => t.status === 'HOD Approved - Sent to Principal' },
  {
    key: 'FACILITY',
    label: 'Facility & WIP',
    color: '#0284c7',
    match: (t) =>
      t.status === 'HOD Approved - Sent to Facility' ||
      t.status === 'Direct Request to Facility' ||
      t.status === 'Work in Progress'
  },
  { key: 'RESOLVED', label: 'Resolved', color: '#16a34a', match: (t) => t.status === 'Resolved' },
  { key: 'REJECTED', label: 'Rejected', color: '#dc2626', match: (t) => String(t.status || '').startsWith('Rejected') }
];

function downloadCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function shortenDeptName(dept) {
  return String(dept || '')
    .replace('Computer Science and Engineering', 'CSE')
    .replace('Information Science and Engineering', 'ISE')
    .replace('Electronics and Communication Engineering', 'ECE')
    .replace('Mechanical Engineering', 'ME')
    .replace('Civil Engineering', 'Civil')
    .replace('Artificial Intelligence & Machine Learning', 'AI & ML')
    .replace('Data Science & Engineering', 'Data Sci.')
    .replace('Master of Business Administration (MBA)', 'MBA')
    .replace('Master of Computer Applications (MCA)', 'MCA')
    .replace('Administration & Central Library', 'Admin')
    .replace('Campus Hostel & Estate Maintenance', 'Estate');
}

export default function AdminDashboard({
  activeTab = 'ANALYTICS',
  onSelectTab,
  currentUser,
  settings,
  contactsData,
  onOpenSettings,
  onSaveSettings,
  onResetSettings,
  onExportSnapshot,
  tickets,
  users,
  auditLogs = [],
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onOpenTicket,
  onDeleteTicket,
  onDownloadPdf
}) {
  const activeDepartments = settings?.departments?.length ? settings.departments : DEPARTMENTS;
  const activeCategories = settings?.categories?.length ? settings.categories : FACILITY_CATEGORIES;

  // Analytics & Filter State
  const [timeWindow, setTimeWindow] = useState('ALL'); // ALL | 30D | 7D
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [chartMode, setChartMode] = useState('DEPARTMENTS'); // DEPARTMENTS | TIMELINE
  const [matrixMode, setMatrixMode] = useState('DEPARTMENTS'); // DEPARTMENTS | CATEGORIES
  const [hoveredBarIdx, setHoveredBarIdx] = useState(null);
  const [activeStageKey, setActiveStageKey] = useState(null);

  // Users, Tickets & Audit Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  // Create Role Account modal state
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newEmpId, setNewEmpId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState(activeDepartments[0]);
  const [newRole, setNewRole] = useState('HOD');
  const [newMobile, setNewMobile] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [userFormError, setUserFormError] = useState('');
  const [userSaving, setUserSaving] = useState(false);

  // Reset Password modal state
  const [resetTargetUser, setResetTargetUser] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  // Destructive confirmation state
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Scoped tickets for Analytics
  const analyticsTickets = useMemo(() => {
    const now = Date.now();
    return tickets.filter((t) => {
      if (selectedDept !== 'ALL' && t.department !== selectedDept) return false;
      if (timeWindow !== 'ALL' && t.date) {
        const ts = Date.parse(t.date);
        if (!Number.isNaN(ts)) {
          const maxDays = timeWindow === '7D' ? 7 : 30;
          if (now - ts > maxDays * 24 * 60 * 60 * 1000) return false;
        }
      }
      return true;
    });
  }, [tickets, selectedDept, timeWindow]);

  const kpis = useMemo(() => {
    const total = analyticsTickets.length;
    const underHod = analyticsTickets.filter((t) => t.status === 'Submitted to HOD').length;
    const atPrincipal = analyticsTickets.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
    const atFacility = analyticsTickets.filter(
      (t) =>
        t.status === 'HOD Approved - Sent to Facility' ||
        t.status === 'Direct Request to Facility' ||
        t.status === 'Work in Progress'
    ).length;
    const resolved = analyticsTickets.filter((t) => t.status === 'Resolved').length;
    const rejected = analyticsTickets.filter((t) => String(t.status || '').startsWith('Rejected')).length;
    const openPipeline = underHod + atPrincipal + atFacility;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    const authorizedUsers = users.filter((u) => u.authorized !== false).length;

    const slaOverdue = analyticsTickets.filter(
      (t) => t.status !== 'Resolved' && !String(t.status || '').startsWith('Rejected') && getTicketAgeHours(t) > 48
    ).length;
    const estimatedSpend = analyticsTickets.reduce(
      (sum, t) => sum + parseCostAmount(t.facilityAction?.approximateCost),
      0
    );
    const disbursedSpend = analyticsTickets.reduce(
      (sum, t) => sum + parseCostAmount(t.disbursementAction?.amount),
      0
    );
    const verifiedList = analyticsTickets.filter((t) => t.verificationAction?.rating);
    const satisfactoryCount = verifiedList.filter((t) => t.verificationAction.rating === 'Satisfactory').length;
    const satisfactionRate =
      verifiedList.length > 0 ? Math.round((satisfactoryCount / verifiedList.length) * 100) : null;

    return {
      total,
      openPipeline,
      resolved,
      rejected,
      resolutionRate,
      authorizedUsers,
      suspendedUsers: users.length - authorizedUsers,
      slaOverdue,
      estimatedSpend,
      disbursedSpend,
      verifiedTotal: verifiedList.length,
      satisfactionRate
    };
  }, [analyticsTickets, users]);

  // Department Performance Matrix
  const deptBreakdown = useMemo(() => {
    return activeDepartments
      .map((dept) => {
        const list = analyticsTickets.filter((t) => t.department === dept);
        const hod = list.filter((t) => t.status === 'Submitted to HOD').length;
        const principal = list.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
        const facility = list.filter(
          (t) =>
            t.status === 'HOD Approved - Sent to Facility' ||
            t.status === 'Direct Request to Facility' ||
            t.status === 'Work in Progress'
        ).length;
        const resolved = list.filter((t) => t.status === 'Resolved').length;
        const rejected = list.filter((t) => String(t.status || '').startsWith('Rejected')).length;
        const total = list.length;
        return {
          name: dept,
          short: shortenDeptName(dept),
          total,
          hod,
          principal,
          facility,
          resolved,
          rejected,
          rate: total > 0 ? Math.round((resolved / total) * 100) : 0
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [activeDepartments, analyticsTickets]);

  const categoryBreakdown = useMemo(() => {
    return activeCategories
      .map((cat) => {
        const list = analyticsTickets.filter((t) => t.category === cat);
        const hod = list.filter((t) => t.status === 'Submitted to HOD').length;
        const principal = list.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
        const facility = list.filter(
          (t) =>
            t.status === 'HOD Approved - Sent to Facility' ||
            t.status === 'Direct Request to Facility' ||
            t.status === 'Work in Progress'
        ).length;
        const resolved = list.filter((t) => t.status === 'Resolved').length;
        const rejected = list.filter((t) => String(t.status || '').startsWith('Rejected')).length;
        const total = list.length;
        return {
          name: cat,
          short: cat.split('&')[0].trim(),
          total,
          hod,
          principal,
          facility,
          resolved,
          rejected,
          rate: total > 0 ? Math.round((resolved / total) * 100) : 0
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [activeCategories, analyticsTickets]);

  // Daily Submission & Resolution Series
  const timelineSeries = useMemo(() => {
    const map = new Map();
    analyticsTickets.forEach((t) => {
      const d = t.date || 'Unknown';
      const entry = map.get(d) || { label: d, short: d.slice(5), total: 0, resolved: 0 };
      entry.total += 1;
      if (t.status === 'Resolved') entry.resolved += 1;
      map.set(d, entry);
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label)).slice(-10);
  }, [analyticsTickets]);

  const barChartData = useMemo(() => {
    if (chartMode === 'TIMELINE') {
      return timelineSeries.map((d) => ({
        key: d.label,
        label: d.short,
        fullLabel: d.label,
        total: d.total,
        resolved: d.resolved
      }));
    }
    return deptBreakdown.slice(0, 8).map((d) => ({
      key: d.name,
      label: d.short,
      fullLabel: d.name,
      total: d.total,
      resolved: d.resolved
    }));
  }, [chartMode, timelineSeries, deptBreakdown]);

  const maxChartVal = Math.max(1, ...barChartData.map((b) => b.total));

  // Ring Chart Calculations
  const stageRing = useMemo(() => {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const raw = STAGE_DEFINITIONS.map((st) => ({
      ...st,
      value: analyticsTickets.filter(st.match).length
    }));
    const sum = raw.reduce((acc, s) => acc + s.value, 0);
    let offset = 0;
    const arcs = raw.map((seg) => {
      const pct = sum > 0 ? Math.round((seg.value / sum) * 100) : 0;
      const length = sum > 0 ? (seg.value / sum) * circumference : 0;
      const item = { ...seg, pct, length, offset };
      offset += length;
      return item;
    });
    const focused = arcs.find((a) => a.key === activeStageKey) || null;
    return { radius, circumference, sum, arcs, focused };
  }, [analyticsTickets, activeStageKey]);

  // Recent Real Activity Feed
  const recentActivity = useMemo(() => {
    const events = [];
    analyticsTickets.forEach((t) => {
      (t.timeline || []).forEach((ev, idx) => {
        events.push({
          id: `${t.id}-${idx}`,
          ticket: t,
          at: ev.at || t.date,
          action: ev.action,
          by: ev.by,
          department: t.department
        });
      });
    });
    return events.slice(0, 6);
  }, [analyticsTickets]);

  // Filtered Users, Tickets & Audit Logs
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (selectedDept !== 'ALL' && u.department !== selectedDept) return false;
      if (!q) return true;
      return (
        u.employeeId.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, selectedDept, searchQuery]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (selectedDept !== 'ALL' && t.department !== selectedDept) return false;
      if (ticketPriorityFilter !== 'ALL' && t.priority !== ticketPriorityFilter) return false;
      if (ticketStatusFilter !== 'ALL') {
        const def = STAGE_DEFINITIONS.find((s) => s.key === ticketStatusFilter);
        if (def && !def.match(t)) return false;
      }
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.items?.some((it) => it.particulars.toLowerCase().includes(q) || it.location.toLowerCase().includes(q))
      );
    });
  }, [tickets, selectedDept, ticketPriorityFilter, ticketStatusFilter, searchQuery]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (log) =>
        (log.actor || '').toLowerCase().includes(q) ||
        (log.action || '').toLowerCase().includes(q) ||
        (log.target || '').toLowerCase().includes(q) ||
        (log.detail || '').toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const handleExportTicketsCsv = () => {
    downloadCsv(
      `atria-requisitions-${new Date().toISOString().split('T')[0]}.csv`,
      ['Ticket ID', 'Reference No', 'Date', 'Department', 'Category', 'Priority', 'Requester', 'Status', 'Approx Cost', 'Disbursed', 'Verification'],
      analyticsTickets.map((t) => [
        t.id,
        t.refNo,
        t.date,
        t.department,
        t.category,
        t.priority,
        `${t.requesterName} (${t.requesterId})`,
        t.status,
        t.facilityAction?.approximateCost || '',
        t.disbursementAction?.amount || '',
        t.verificationAction?.rating || ''
      ])
    );
  };

  const handleExportUsersCsv = () => {
    downloadCsv(
      `atria-users-${new Date().toISOString().split('T')[0]}.csv`,
      ['Employee ID', 'Name', 'Role', 'Department', 'Mobile', 'Email', 'Status', 'Joined Date'],
      filteredUsers.map((u) => [
        u.employeeId,
        u.name,
        ROLES[u.role]?.label || u.role,
        u.department,
        u.mobile || '',
        u.email || '',
        u.authorized !== false ? 'Authorized' : 'Suspended',
        u.joinedDate || ''
      ])
    );
  };

  const handleExportAuditCsv = () => {
    downloadCsv(
      `atria-audit-log-${new Date().toISOString().split('T')[0]}.csv`,
      ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Detail'],
      filteredAuditLogs.map((l) => [l.at, l.actor, l.role, l.action, l.target, l.detail])
    );
  };

  const handleCreateUserSubmit = async (e) => {
    e.preventDefault();
    setUserFormError('');
    setUserSaving(true);
    try {
      await onCreateUser({
        employeeId: newEmpId.trim().toUpperCase(),
        name: newName.trim(),
        department: newDept,
        role: newRole,
        mobile: newMobile.trim(),
        email: newEmail.trim(),
        password: newPassword
      });
      setShowCreateUser(false);
      setNewEmpId('');
      setNewName('');
      setNewMobile('');
      setNewEmail('');
      setNewPassword('');
    } catch (err) {
      setUserFormError(err.message || 'Unable to create account.');
    } finally {
      setUserSaving(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setResetError('');
    if (resetPasswordVal.length < 4) {
      setResetError('New password must be at least 4 characters.');
      return;
    }
    setResetBusy(true);
    try {
      await onUpdateUser(resetTargetUser.employeeId, { password: resetPasswordVal });
      setResetTargetUser(null);
      setResetPasswordVal('');
    } catch (err) {
      setResetError(err.message || 'Failed to update password.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.type === 'USER') {
        await onDeleteUser(confirmState.id);
      } else {
        await onDeleteTicket(confirmState.id);
      }
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const drillToTickets = (dept = 'ALL', stageKey = 'ALL') => {
    setSelectedDept(dept);
    setTicketStatusFilter(stageKey);
    if (onSelectTab) onSelectTab('TICKETS');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* SECTION 1: CLEAN INTERACTIVE ANALYTICS */}
      {activeTab === 'ANALYTICS' && (
        <>
          <div
            className="card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              padding: '14px 20px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: 3,
                  background: 'var(--surface-subtle)',
                  borderRadius: 'var(--radius-md)',
                  gap: 2
                }}
              >
                {[
                  { id: 'ALL', label: 'All Time' },
                  { id: '30D', label: '30 Days' },
                  { id: '7D', label: '7 Days' }
                ].map((win) => {
                  const active = timeWindow === win.id;
                  return (
                    <button
                      key={win.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTimeWindow(win.id)}
                      style={{
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: 7,
                        fontSize: 12,
                        fontWeight: 700,
                        background: active ? 'var(--surface)' : 'transparent',
                        color: active ? 'var(--ink)' : 'var(--muted)',
                        boxShadow: active ? 'var(--shadow-sm)' : 'none'
                      }}
                    >
                      {win.label}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="Filter analytics by department"
                className="input toolbar-select"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ padding: '7px 10px', fontSize: 12 }}
              >
                <option value="ALL">All Departments ({activeDepartments.length})</option>
                {activeDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn small secondary"
                onClick={handleExportTicketsCsv}
                disabled={analyticsTickets.length === 0}
              >
                <Download size={14} aria-hidden="true" />
                Export CSV
              </button>
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  setUserFormError('');
                  setNewDept(activeDepartments[0]);
                  setShowCreateUser(true);
                }}
              >
                <UserPlus size={14} aria-hidden="true" />
                Create Role Account
              </button>
            </div>
          </div>

          {/* Primary 4 KPI Cards */}
          <div className="grid-cards-kpi">
            <button
              type="button"
              className="card stat"
              onClick={() => drillToTickets(selectedDept, 'ALL')}
              style={{ '--stat-color': 'var(--primary)' }}
            >
              <div className="stat-icon" aria-hidden="true">
                <ClipboardList size={18} />
              </div>
              <h3 className="tabular-nums">{kpis.total}</h3>
              <p>Total Requisitions</p>
            </button>

            <button
              type="button"
              className="card stat"
              onClick={() => drillToTickets(selectedDept, 'FACILITY')}
              style={{ '--stat-color': '#d97706' }}
            >
              <div className="stat-icon" aria-hidden="true">
                <Clock size={18} />
              </div>
              <h3 className="tabular-nums">{kpis.openPipeline}</h3>
              <p>Active in Workflow</p>
            </button>

            <button
              type="button"
              className="card stat"
              onClick={() => drillToTickets(selectedDept, 'RESOLVED')}
              style={{ '--stat-color': '#16a34a' }}
            >
              <div className="stat-icon" aria-hidden="true">
                <CheckCircle2 size={18} />
              </div>
              <h3 className="tabular-nums">{kpis.resolutionRate}%</h3>
              <p>Resolved ({kpis.resolved} closed)</p>
            </button>

            <button
              type="button"
              className="card stat"
              onClick={() => onSelectTab && onSelectTab('USERS')}
              style={{ '--stat-color': '#0284c7' }}
            >
              <div className="stat-icon" aria-hidden="true">
                <ShieldCheck size={18} />
              </div>
              <h3 className="tabular-nums">{kpis.authorizedUsers}</h3>
              <p>Authorized Accounts ({kpis.suspendedUsers} suspended)</p>
            </button>
          </div>

          {/* Financial, SLA & Satisfaction Strip */}
          <div className="grid-cards-auto">
            <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <IndianRupee size={20} style={{ color: 'var(--primary)', flexShrink: 0 }} aria-hidden="true" />
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Cost Ledger (Est. vs Disbursed)</div>
                <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                  ₹{kpis.estimatedSpend.toLocaleString('en-IN')} / ₹{kpis.disbursedSpend.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} style={{ color: kpis.slaOverdue > 0 ? '#dc2626' : '#15803d', flexShrink: 0 }} aria-hidden="true" />
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Open Orders Past 48h SLA</div>
                <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: kpis.slaOverdue > 0 ? '#dc2626' : 'var(--ink)' }}>
                  {kpis.slaOverdue} Overdue Requisitions
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <ThumbsUp size={20} style={{ color: '#0f766e', flexShrink: 0 }} aria-hidden="true" />
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>Requester Sign-off Satisfaction</div>
                <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                  {kpis.satisfactionRate !== null
                    ? `${kpis.satisfactionRate}% (${kpis.verifiedTotal} verified)`
                    : 'Awaiting initial verifications'}
                </div>
              </div>
            </div>
          </div>

          {/* Responsive Main Interactive Charts Grid */}
          <div className="analytics-split-grid">
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--ink)' }}>
                    {chartMode === 'DEPARTMENTS' ? 'Department Volume vs Resolution' : 'Daily Requisition Trend'}
                  </h3>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    padding: 3,
                    background: 'var(--surface-subtle)',
                    borderRadius: 'var(--radius-md)',
                    gap: 2
                  }}
                >
                  {[
                    { id: 'DEPARTMENTS', label: 'Departments' },
                    { id: 'TIMELINE', label: 'Timeline' }
                  ].map((mode) => {
                    const active = chartMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setChartMode(mode.id);
                          setHoveredBarIdx(null);
                        }}
                        style={{
                          border: 'none',
                          padding: '5px 11px',
                          borderRadius: 7,
                          fontSize: 12,
                          fontWeight: 700,
                          background: active ? 'var(--surface)' : 'transparent',
                          color: active ? 'var(--ink)' : 'var(--muted)',
                          boxShadow: active ? 'var(--shadow-sm)' : 'none'
                        }}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {barChartData.length === 0 || analyticsTickets.length === 0 ? (
                <div className="empty" style={{ padding: '48px 16px' }}>
                  <BarChart3 size={28} style={{ margin: '0 auto 8px', opacity: 0.4 }} aria-hidden="true" />
                  <div>No requisition volume recorded in this range yet.</div>
                </div>
              ) : (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--surface-subtle)',
                      marginBottom: 12,
                      fontSize: 12
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--ink)' }}>
                      {hoveredBarIdx !== null && barChartData[hoveredBarIdx]
                        ? barChartData[hoveredBarIdx].fullLabel
                        : chartMode === 'DEPARTMENTS'
                        ? 'All Departments Overview'
                        : 'Chronological Submission Summary'}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--muted)', fontWeight: 700 }}>
                      {hoveredBarIdx !== null && barChartData[hoveredBarIdx]
                        ? `${barChartData[hoveredBarIdx].total} Total · ${barChartData[hoveredBarIdx].resolved} Resolved`
                        : `${analyticsTickets.length} Total · ${kpis.resolved} Resolved`}
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 640 220"
                    style={{ width: '100%', height: 220, display: 'block', overflow: 'visible' }}
                    role="img"
                    aria-label="Interactive Requisition Volume Chart"
                  >
                    {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                      const y = 175 - step * 145;
                      const val = Math.round(step * maxChartVal);
                      return (
                        <g key={step}>
                          <line x1="36" y1={y} x2="624" y2={y} stroke="var(--line)" strokeDasharray={step === 0 ? undefined : '3 3'} />
                          <text x="28" y={y + 4} textAnchor="end" fontSize="10" fill="var(--muted)" fontFamily="JetBrains Mono, monospace">
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {barChartData.map((bar, idx) => {
                      const slotW = 580 / Math.max(1, barChartData.length);
                      const barW = Math.min(34, Math.max(12, slotW * 0.44));
                      const cx = 42 + idx * slotW + slotW / 2;
                      const totalH = (bar.total / maxChartVal) * 145;
                      const resolvedH = (bar.resolved / maxChartVal) * 145;
                      const isHovered = hoveredBarIdx === idx;
                      return (
                        <g
                          key={bar.key}
                          style={{ cursor: chartMode === 'DEPARTMENTS' ? 'pointer' : 'default' }}
                          onMouseEnter={() => setHoveredBarIdx(idx)}
                          onMouseLeave={() => setHoveredBarIdx(null)}
                          onClick={() => {
                            if (chartMode === 'DEPARTMENTS') {
                              drillToTickets(bar.key, 'ALL');
                            }
                          }}
                        >
                          <rect
                            x={cx - slotW / 2 + 2}
                            y={24}
                            width={slotW - 4}
                            height={155}
                            rx="6"
                            fill={isHovered ? 'var(--primary-soft)' : 'transparent'}
                          />
                          <rect
                            x={cx - barW / 2}
                            y={175 - totalH}
                            width={barW}
                            height={Math.max(bar.total > 0 ? 3 : 0, totalH)}
                            rx="5"
                            fill="var(--primary)"
                            opacity={isHovered ? 1 : 0.85}
                          />
                          {bar.resolved > 0 && (
                            <rect
                              x={cx - barW / 2}
                              y={175 - resolvedH}
                              width={barW}
                              height={Math.max(3, resolvedH)}
                              rx="5"
                              fill="#16a34a"
                            />
                          )}
                          <text
                            x={cx}
                            y="196"
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight={isHovered ? '800' : '600'}
                            fill={isHovered ? 'var(--ink)' : 'var(--muted)'}
                          >
                            {bar.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16, fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: 'var(--primary)' }} aria-hidden="true" />
                      Total Requisitions
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: '#16a34a' }} aria-hidden="true" />
                      Resolved
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--ink)' }}>
                    Workflow Distribution
                  </h3>
                  {activeStageKey && (
                    <button
                      type="button"
                      className="btn small secondary"
                      onClick={() => drillToTickets(selectedDept, activeStageKey)}
                    >
                      Inspect Cases
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6px 0 12px' }}>
                  <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Workflow Distribution Ring">
                    <circle cx="80" cy="80" r={stageRing.radius} fill="none" stroke="var(--surface-subtle)" strokeWidth="16" />
                    {stageRing.sum > 0 &&
                      stageRing.arcs.map((seg) =>
                        seg.length > 0 ? (
                          <circle
                            key={seg.key}
                            cx="80"
                            cy="80"
                            r={stageRing.radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={activeStageKey === seg.key ? '20' : '16'}
                            strokeDasharray={`${seg.length} ${stageRing.circumference}`}
                            strokeDashoffset={-seg.offset}
                            transform="rotate(-90 80 80)"
                            style={{ cursor: 'pointer', transition: 'stroke-width 150ms ease' }}
                            onMouseEnter={() => setActiveStageKey(seg.key)}
                            onClick={() => setActiveStageKey(activeStageKey === seg.key ? null : seg.key)}
                          />
                        ) : null
                      )}
                    <text x="80" y="75" textAnchor="middle" fontSize="24" fontWeight="800" fill="var(--ink)">
                      {stageRing.focused ? stageRing.focused.value : stageRing.sum}
                    </text>
                    <text x="80" y="95" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--muted)">
                      {stageRing.focused ? `${stageRing.focused.pct}%` : 'Total Cases'}
                    </text>
                  </svg>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {stageRing.arcs.map((seg) => {
                    const active = activeStageKey === seg.key;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onMouseEnter={() => setActiveStageKey(seg.key)}
                        onClick={() => drillToTickets(selectedDept, seg.key)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          width: '100%',
                          padding: '7px 10px',
                          borderRadius: 'var(--radius-md)',
                          border: `1px solid ${active ? seg.color : 'transparent'}`,
                          background: active ? 'var(--surface-subtle)' : 'transparent',
                          color: 'var(--ink)',
                          fontSize: 12.5
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                          <span style={{ width: 9, height: 9, borderRadius: 3, background: seg.color }} aria-hidden="true" />
                          {seg.label}
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--muted)' }}>
                          {seg.value} ({seg.pct}%)
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Performance Matrix Table + Recent Activity */}
          <div className="analytics-split-grid">
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--line)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap'
                }}
              >
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                  {matrixMode === 'DEPARTMENTS' ? 'Department Performance Matrix' : 'Facility Category Breakdown'}
                </h3>

                <div
                  style={{
                    display: 'inline-flex',
                    padding: 3,
                    background: 'var(--surface-subtle)',
                    borderRadius: 'var(--radius-md)',
                    gap: 2
                  }}
                >
                  {[
                    { id: 'DEPARTMENTS', label: 'By Department' },
                    { id: 'CATEGORIES', label: 'By Category' }
                  ].map((m) => {
                    const active = matrixMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMatrixMode(m.id)}
                        style={{
                          border: 'none',
                          padding: '5px 10px',
                          borderRadius: 7,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background: active ? 'var(--surface)' : 'transparent',
                          color: active ? 'var(--ink)' : 'var(--muted)'
                        }}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{matrixMode === 'DEPARTMENTS' ? 'DEPARTMENT' : 'CATEGORY'}</th>
                      <th style={{ textAlign: 'right' }}>TOTAL</th>
                      <th style={{ textAlign: 'right' }}>HOD</th>
                      <th style={{ textAlign: 'right' }}>FACILITY</th>
                      <th style={{ textAlign: 'right' }}>RESOLVED</th>
                      <th style={{ textAlign: 'right' }}>RATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(matrixMode === 'DEPARTMENTS' ? deptBreakdown : categoryBreakdown).map((row) => (
                      <tr
                        key={row.name}
                        onClick={() => {
                          if (matrixMode === 'DEPARTMENTS') {
                            drillToTickets(row.name, 'ALL');
                          }
                        }}
                        style={{ cursor: matrixMode === 'DEPARTMENTS' ? 'pointer' : 'default' }}
                      >
                        <td style={{ fontWeight: 700 }}>{row.name}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 700 }}>{row.total}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--muted)' }}>{row.hod}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--muted)' }}>{row.facility}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--success)', fontWeight: 700 }}>{row.resolved}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 700 }}>{row.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Activity size={16} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Recent Workflow Activity</h3>
              </div>

              {recentActivity.length === 0 ? (
                <div className="empty" style={{ padding: '32px 12px' }}>
                  No recent workflow events recorded yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {recentActivity.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onOpenTicket(ev.ticket)}
                      style={{
                        textAlign: 'left',
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--line)',
                        background: 'var(--surface-subtle)',
                        color: 'var(--ink)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12 }}>
                        <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)' }}>
                          {ev.ticket.id}
                        </span>
                        <span className="tabular-nums" style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {ev.at}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12.5, marginTop: 3 }}>
                        {ev.action}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
                        {ev.by} · {ev.department}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <CampusContactsSection
            contactsData={contactsData}
            currentUser={currentUser}
            settings={settings}
            onConfigureContacts={onOpenSettings}
          />
        </>
      )}

      {/* SECTION 2: USERS & ROLE AUTHORIZATION */}
      {activeTab === 'USERS' && (
        <>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: `All (${users.length})` },
                ...VALID_ROLE_KEYS.map((rk) => ({
                  id: rk,
                  label: `${ROLES[rk].label} (${users.filter((u) => u.role === rk).length})`
                }))
              ].map((tab) => {
                const active = roleFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRoleFilter(tab.id)}
                    className="tabular-nums"
                    style={{
                      padding: '6px 11px',
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${active ? 'var(--primary)' : 'var(--line)'}`,
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      color: active ? 'var(--primary)' : 'var(--muted)',
                      fontWeight: 700,
                      fontSize: 12
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="toolbar-controls">
              <div className="search-field">
                <input
                  type="text"
                  className="input"
                  aria-label="Search institutional accounts"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: 32, fontSize: 12, paddingTop: 7, paddingBottom: 7 }}
                />
                <Search
                  size={14}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted)',
                    pointerEvents: 'none'
                  }}
                />
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={handleExportUsersCsv}
                disabled={filteredUsers.length === 0}
              >
                <Download size={13} aria-hidden="true" />
                Export CSV
              </button>
              <button
                type="button"
                className="btn small green"
                onClick={() => {
                  setUserFormError('');
                  setNewDept(activeDepartments[0]);
                  setShowCreateUser(true);
                }}
              >
                <UserPlus size={14} aria-hidden="true" />
                Create Role Account
              </button>
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="empty">No registered user accounts match the current filter.</div>
          ) : (
            <>
              <div className="desktop-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>EMPLOYEE ID</th>
                      <th>NAME &amp; CONTACT</th>
                      <th>DEPARTMENT</th>
                      <th>ASSIGNED ROLE</th>
                      <th>ACCESS</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const roleMeta = ROLES[u.role] || ROLES.STAFF;
                      const safeAvatar = sanitizeAvatar(u.avatarUrl);
                      const telHref = sanitizeTel(u.mobile);
                      const mailHref = sanitizeMailto(u.email);
                      return (
                        <tr key={u.employeeId}>
                          <td>
                            <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                              {u.employeeId}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: 9,
                                  background: roleMeta.badgeColor,
                                  color: '#ffffff',
                                  display: 'grid',
                                  placeItems: 'center',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  overflow: 'hidden',
                                  flexShrink: 0
                                }}
                              >
                                {safeAvatar ? (
                                  <img
                                    src={safeAvatar}
                                    alt={u.name}
                                    referrerPolicy="no-referrer"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  (u.name || 'U').slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{u.name}</div>
                                <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                                  {telHref && (
                                    <a
                                      href={telHref}
                                      className="mono"
                                      style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    >
                                      <Phone size={11} aria-hidden="true" />
                                      {u.mobile}
                                    </a>
                                  )}
                                  {mailHref && (
                                    <a
                                      href={mailHref}
                                      style={{ color: 'var(--muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    >
                                      <Mail size={11} aria-hidden="true" />
                                      {u.email}
                                    </a>
                                  )}
                                  {!telHref && !mailHref && <span>No contact info</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ fontSize: 12 }}>{u.department}</td>
                          <td>
                            <select
                              aria-label={`Role for ${u.name}`}
                              className="input"
                              value={u.role}
                              onChange={(e) => onUpdateUser(u.employeeId, { role: e.target.value })}
                              style={{ padding: '5px 8px', fontSize: 12, width: 170 }}
                            >
                              {VALID_ROLE_KEYS.map((rk) => (
                                <option key={rk} value={rk}>
                                  {ROLES[rk].label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => onUpdateUser(u.employeeId, { authorized: !u.authorized })}
                              style={{
                                border: 'none',
                                borderRadius: 999,
                                padding: '4px 10px',
                                fontSize: 11,
                                fontWeight: 700,
                                background: u.authorized ? 'rgba(21, 128, 61, 0.14)' : 'rgba(220, 38, 38, 0.14)',
                                color: u.authorized ? 'var(--success)' : 'var(--danger)'
                              }}
                            >
                              {u.authorized ? 'Authorized' : 'Suspended'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn small secondary"
                                onClick={() => {
                                  setResetTargetUser(u);
                                  setResetPasswordVal('');
                                  setResetError('');
                                }}
                                aria-label={`Reset password for ${u.employeeId}`}
                              >
                                <KeyRound size={13} aria-hidden="true" />
                                Reset Key
                              </button>
                              <button
                                type="button"
                                className="btn small secondary"
                                style={{ color: 'var(--danger)' }}
                                onClick={() =>
                                  setConfirmState({
                                    type: 'USER',
                                    id: u.employeeId,
                                    label: `${u.name} (${u.employeeId})`
                                  })
                                }
                                aria-label={`Delete user ${u.employeeId}`}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mobile-ticket-list">
                {filteredUsers.map((u) => {
                  const roleMeta = ROLES[u.role] || ROLES.STAFF;
                  const telHref = sanitizeTel(u.mobile);
                  const mailHref = sanitizeMailto(u.email);
                  return (
                    <div key={u.employeeId} className="mobile-ticket-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                          {u.employeeId}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateUser(u.employeeId, { authorized: !u.authorized })}
                          style={{
                            border: 'none',
                            borderRadius: 999,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 700,
                            background: u.authorized ? 'rgba(21, 128, 61, 0.14)' : 'rgba(220, 38, 38, 0.14)',
                            color: u.authorized ? 'var(--success)' : 'var(--danger)'
                          }}
                        >
                          {u.authorized ? 'Authorized' : 'Suspended'}
                        </button>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {roleMeta.label} · {u.department}
                      </div>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
                        {telHref && (
                          <a
                            href={telHref}
                            className="mono"
                            style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Phone size={12} aria-hidden="true" />
                            {u.mobile}
                          </a>
                        )}
                        {mailHref && (
                          <a
                            href={mailHref}
                            style={{ color: 'var(--ink)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Mail size={12} aria-hidden="true" />
                            {u.email}
                          </a>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
                        <select
                          aria-label={`Role for ${u.name}`}
                          className="input"
                          value={u.role}
                          onChange={(e) => onUpdateUser(u.employeeId, { role: e.target.value })}
                          style={{ padding: '6px 8px', fontSize: 12, flex: '1 1 160px' }}
                        >
                          {VALID_ROLE_KEYS.map((rk) => (
                            <option key={rk} value={rk}>
                              {ROLES[rk].label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn small secondary"
                          onClick={() => {
                            setResetTargetUser(u);
                            setResetPasswordVal('');
                            setResetError('');
                          }}
                        >
                          <KeyRound size={13} aria-hidden="true" />
                          Reset Key
                        </button>
                        <button
                          type="button"
                          className="btn small secondary"
                          style={{ color: 'var(--danger)' }}
                          onClick={() =>
                            setConfirmState({
                              type: 'USER',
                              id: u.employeeId,
                              label: `${u.name} (${u.employeeId})`
                            })
                          }
                          aria-label={`Delete user ${u.employeeId}`}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <CampusContactsSection
          contactsData={contactsData}
          currentUser={currentUser}
          settings={settings}
          onConfigureContacts={onOpenSettings}
        />
      </>
      )}

      {/* SECTION 3: ALL REQUISITIONS REGISTER */}
      {activeTab === 'TICKETS' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: `All (${tickets.length})` },
                ...STAGE_DEFINITIONS.map((st) => ({
                  id: st.key,
                  label: `${st.label} (${tickets.filter(st.match).length})`
                }))
              ].map((tab) => {
                const active = ticketStatusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTicketStatusFilter(tab.id)}
                    className="tabular-nums"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${active ? 'var(--primary)' : 'var(--line)'}`,
                      background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      color: active ? 'var(--primary)' : 'var(--muted)',
                      fontWeight: 700,
                      fontSize: 11.5
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="toolbar-controls">
              <select
                aria-label="Filter requisitions by department"
                className="input toolbar-select"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ padding: '6px 9px', fontSize: 12 }}
              >
                <option value="ALL">All Departments</option>
                {activeDepartments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter requisitions by priority"
                className="input toolbar-select"
                value={ticketPriorityFilter}
                onChange={(e) => setTicketPriorityFilter(e.target.value)}
                style={{ padding: '6px 9px', fontSize: 12 }}
              >
                <option value="ALL">All Priorities</option>
                <option value="Urgency">Urgency</option>
                <option value="Priority">Priority</option>
                <option value="Normal">Normal</option>
              </select>

              <div className="search-field">
                <input
                  type="text"
                  className="input"
                  aria-label="Search requisitions register"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: 32, fontSize: 12, paddingTop: 6, paddingBottom: 6 }}
                />
                <Search
                  size={14}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted)',
                    pointerEvents: 'none'
                  }}
                />
              </div>

              <button
                type="button"
                className="btn small secondary"
                onClick={handleExportTicketsCsv}
                disabled={filteredTickets.length === 0}
              >
                <Download size={13} aria-hidden="true" />
                Export CSV
              </button>
            </div>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="empty">No requisitions match the selected filters.</div>
          ) : (
            <>
              <div className="desktop-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>TICKET</th>
                      <th>DEPARTMENT</th>
                      <th>PARTICULARS</th>
                      <th>PRIORITY</th>
                      <th>STATUS</th>
                      <th>DATE</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTickets.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                            {t.id}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.requesterName}</div>
                        </td>
                        <td style={{ fontSize: 12 }}>{t.department}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{t.items?.[0]?.particulars}</div>
                          <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.items?.[0]?.location}</div>
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 700 }}>{t.priority}</td>
                        <td>
                          <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {t.status}
                          </span>
                        </td>
                        <td style={{ color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                          {t.date}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                              View
                            </button>
                            <button
                              type="button"
                              className="btn small secondary"
                              onClick={() => onDownloadPdf && onDownloadPdf(t)}
                              aria-label={`Save PDF for ${t.id}`}
                            >
                              <FileDown size={13} aria-hidden="true" />
                              Save PDF
                            </button>
                            <button
                              type="button"
                              className="btn small secondary"
                              style={{ color: 'var(--danger)' }}
                              onClick={() =>
                                setConfirmState({
                                  type: 'TICKET',
                                  id: t.id,
                                  label: `${t.id} (${t.department})`
                                })
                              }
                              aria-label={`Delete requisition ${t.id}`}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mobile-ticket-list">
                {filteredTickets.map((t) => (
                  <div key={t.id} className="mobile-ticket-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)' }}>{t.id}</span>
                      <span className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t.date}</span>
                    </div>
                    <div style={{ fontWeight: 700 }}>{t.items?.[0]?.particulars}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.department} · {t.requesterName}</div>
                    <div>
                      <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {t.status}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                        View
                      </button>
                      <button type="button" className="btn small secondary" onClick={() => onDownloadPdf && onDownloadPdf(t)}>
                        Save PDF
                      </button>
                      <button
                        type="button"
                        className="btn small secondary"
                        style={{ color: 'var(--danger)' }}
                        onClick={() =>
                          setConfirmState({ type: 'TICKET', id: t.id, label: `${t.id} (${t.department})` })
                        }
                        aria-label={`Delete ${t.id}`}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 4: SYSTEM AUDIT LOG */}
      {activeTab === 'AUDIT' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileClock size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                Security &amp; Workflow Audit Trail ({filteredAuditLogs.length})
              </h3>
            </div>

            <div className="toolbar-controls">
              <div className="search-field">
                <input
                  type="text"
                  className="input"
                  aria-label="Search audit logs"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  style={{ paddingLeft: 32, fontSize: 12, paddingTop: 6, paddingBottom: 6 }}
                />
                <Search
                  size={14}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted)',
                    pointerEvents: 'none'
                  }}
                />
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={handleExportAuditCsv}
                disabled={filteredAuditLogs.length === 0}
              >
                <Download size={13} aria-hidden="true" />
                Export Audit CSV
              </button>
            </div>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="empty">No audit events recorded yet.</div>
          ) : (
            <>
              <div className="desktop-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>TIMESTAMP</th>
                      <th>ACTOR</th>
                      <th>ACTION</th>
                      <th>TARGET</th>
                      <th>DETAILS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="tabular-nums" style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                          {log.at}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 12.5 }}>{log.actor}</div>
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{ROLES[log.role]?.label || log.role}</div>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--ink)' }}>{log.action}</td>
                        <td className="mono" style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>
                          {log.target}
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--muted)' }}>{log.detail || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mobile-ticket-list">
                {filteredAuditLogs.map((log) => (
                  <div key={log.id} className="mobile-ticket-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span className="mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary)' }}>
                        {log.target}
                      </span>
                      <span className="tabular-nums" style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {log.at}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{log.action}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {log.actor} ({ROLES[log.role]?.label || log.role})
                    </div>
                    {log.detail && (
                      <div style={{ fontSize: 12, color: 'var(--ink)' }}>{log.detail}</div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 5: PROJECT & UI SETTINGS */}
      {activeTab === 'SETTINGS' && (
        <AdminSettingsView
          settings={settings}
          onSaveSettings={onSaveSettings}
          onResetSettings={onResetSettings}
          onExportSnapshot={onExportSnapshot}
        />
      )}

      {/* CREATE ROLE ACCOUNT MODAL */}
      <AnimatePresence>
        {showCreateUser && (
          <ModalShell
            onClose={() => !userSaving && setShowCreateUser(false)}
            labelledBy="create-role-modal-title"
            maxWidth={540}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>DIRECT PROVISIONING</div>
                <h3 id="create-role-modal-title" style={{ margin: '2px 0 0', fontSize: 18, fontWeight: 800 }}>
                  Create Role Account
                </h3>
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setShowCreateUser(false)}
                disabled={userSaving}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            {userFormError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(220, 38, 38, 0.1)',
                  color: 'var(--danger)',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 14
                }}
              >
                {userFormError}
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit}>
              <div className="grid-2-col" style={{ marginBottom: 12 }}>
                <div>
                  <label htmlFor="admin-new-id" className="form-label">Employee ID</label>
                  <input
                    id="admin-new-id"
                    type="text"
                    className="input mono"
                    value={newEmpId}
                    onChange={(e) => setNewEmpId(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="admin-new-role" className="form-label">Assign Role</label>
                  <select
                    id="admin-new-role"
                    className="input"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    required
                  >
                    {VALID_ROLE_KEYS.map((rk) => (
                      <option key={rk} value={rk}>
                        {ROLES[rk].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-2-col" style={{ marginBottom: 12 }}>
                <div>
                  <label htmlFor="admin-new-name" className="form-label">Full Name</label>
                  <input
                    id="admin-new-name"
                    type="text"
                    className="input"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="admin-new-email" className="form-label">Email (Optional)</label>
                  <input
                    id="admin-new-email"
                    type="email"
                    className="input"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label htmlFor="admin-new-dept" className="form-label">Department / Section</label>
                <select
                  id="admin-new-dept"
                  className="input"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  required
                >
                  {activeDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2-col" style={{ marginBottom: 18 }}>
                <div>
                  <label htmlFor="admin-new-mobile" className="form-label">Mobile Number (Optional)</label>
                  <input
                    id="admin-new-mobile"
                    type="tel"
                    className="input"
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="admin-new-pass" className="form-label">Initial Password</label>
                  <input
                    id="admin-new-pass"
                    type="password"
                    className="input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setShowCreateUser(false)}
                  disabled={userSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={userSaving}>
                  {userSaving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </AnimatePresence>

      {/* RESET PASSWORD MODAL */}
      <AnimatePresence>
        {resetTargetUser && (
          <ModalShell
            onClose={() => !resetBusy && setResetTargetUser(null)}
            labelledBy="reset-pass-title"
            maxWidth={420}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div className="mono" style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>
                  {resetTargetUser.employeeId}
                </div>
                <h3 id="reset-pass-title" style={{ margin: '2px 0 0', fontSize: 17, fontWeight: 800 }}>
                  Set New Password for {resetTargetUser.name}
                </h3>
              </div>
              <button
                type="button"
                className="btn small secondary"
                onClick={() => setResetTargetUser(null)}
                disabled={resetBusy}
                aria-label="Close modal"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            {resetError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(220, 38, 38, 0.1)',
                  color: 'var(--danger)',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 12
                }}
              >
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="admin-reset-pass" className="form-label">New Password</label>
                <input
                  id="admin-reset-pass"
                  type="password"
                  className="input"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setResetTargetUser(null)}
                  disabled={resetBusy}
                >
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={resetBusy}>
                  {resetBusy ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </ModalShell>
        )}
      </AnimatePresence>

      {/* DESTRUCTIVE CONFIRMATION DIALOG */}
      <AnimatePresence>
        {confirmState && (
          <AlertConfirmDialog
            title={
              confirmState.type === 'USER'
                ? 'Delete User Account?'
                : 'Delete Requisition Record?'
            }
            message={
              confirmState.type === 'USER'
                ? `This permanently removes access for ${confirmState.label}.`
                : `This permanently removes maintenance requisition ${confirmState.label}.`
            }
            confirmLabel={confirmState.type === 'USER' ? 'Delete Account' : 'Delete Requisition'}
            busy={confirmBusy}
            onConfirm={handleConfirmDelete}
            onCancel={() => !confirmBusy && setConfirmState(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
