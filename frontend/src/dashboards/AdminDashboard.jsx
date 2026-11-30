import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  KeyRound,
  PieChart,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { DEPARTMENTS, ROLES } from '../data/initialData';
import ModalShell from '../components/ModalShell';
import AlertConfirmDialog from '../components/AlertConfirmDialog';

const VALID_ROLE_KEYS = ['STAFF', 'HOD', 'PRINCIPAL', 'FACILITY_SUPERVISOR', 'ADMIN'];

export default function AdminDashboard({
  activeTab = 'ANALYTICS',
  onSelectTab,
  tickets,
  users,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onOpenTicket,
  onDeleteTicket,
  onOpenPrint
}) {
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Role Account modal state
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newEmpId, setNewEmpId] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState(DEPARTMENTS[0]);
  const [newRole, setNewRole] = useState('HOD');
  const [newMobile, setNewMobile] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [userFormError, setUserFormError] = useState('');
  const [userSaving, setUserSaving] = useState(false);

  // Reset Password modal state
  const [resetTargetUser, setResetTargetUser] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  // Destructive confirmation state
  const [confirmState, setConfirmState] = useState(null); // { type: 'USER' | 'TICKET', id, label }
  const [confirmBusy, setConfirmBusy] = useState(false);

  const stats = useMemo(() => {
    const total = tickets.length;
    const underHod = tickets.filter((t) => t.status === 'Submitted to HOD').length;
    const atPrincipal = tickets.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
    const atFacility = tickets.filter(
      (t) =>
        t.status === 'HOD Approved - Sent to Facility' ||
        t.status === 'Direct Request to Facility' ||
        t.status === 'Work in Progress'
    ).length;
    const resolved = tickets.filter((t) => t.status === 'Resolved').length;
    const rejected = tickets.filter((t) => String(t.status || '').startsWith('Rejected')).length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      total,
      underHod,
      atPrincipal,
      atFacility,
      resolved,
      rejected,
      resolutionRate
    };
  }, [tickets]);

  const deptAnalytics = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const deptTickets = tickets.filter((t) => t.department === dept);
      const resolved = deptTickets.filter((t) => t.status === 'Resolved').length;
      return {
        dept,
        shortName: dept
          .replace('Engineering', 'Engg.')
          .replace('Artificial Intelligence & Machine Learning', 'AI & ML')
          .replace('Master of Business Administration (MBA)', 'MBA')
          .replace('Master of Computer Applications (MCA)', 'MCA')
          .replace('Administration & Central Library', 'Admin & Library')
          .replace('Campus Hostel & Estate Maintenance', 'Hostel & Estate'),
        total: deptTickets.length,
        resolved
      };
    }).sort((a, b) => b.total - a.total);
  }, [tickets]);

  const maxDeptTotal = Math.max(1, ...deptAnalytics.map((d) => d.total));

  const urgencyStats = useMemo(() => {
    const total = Math.max(1, tickets.length);
    return [
      { key: 'Urgency', count: tickets.filter((t) => t.priority === 'Urgency').length, color: '#dc2626' },
      { key: 'Priority', count: tickets.filter((t) => t.priority === 'Priority').length, color: '#b45309' },
      { key: 'Normal', count: tickets.filter((t) => t.priority === 'Normal').length, color: '#0369a1' }
    ].map((u) => ({ ...u, pct: Math.round((u.count / total) * 100) }));
  }, [tickets]);

  // SVG Donut segments for Workflow Stage Breakdown
  const donutSegments = useMemo(() => {
    const raw = [
      { label: 'At HOD Review', value: stats.underHod, color: '#d97706' },
      { label: 'At Principal Desk', value: stats.atPrincipal, color: '#6d28d9' },
      { label: 'Facility Execution', value: stats.atFacility, color: '#0369a1' },
      { label: 'Resolved', value: stats.resolved, color: '#15803d' },
      { label: 'Rejected', value: stats.rejected, color: '#dc2626' }
    ];
    const sum = raw.reduce((acc, s) => acc + s.value, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const arcs = raw.map((seg) => {
      const length = sum > 0 ? (seg.value / sum) * circumference : 0;
      const item = { ...seg, length, offset };
      offset += length;
      return item;
    });
    return { radius, circumference, sum, arcs };
  }, [stats]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.employeeId.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchDept = selectedDept === 'ALL' || t.department === selectedDept;
      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.items?.some((it) => it.particulars.toLowerCase().includes(q));
      return matchDept && matchQuery;
    });
  }, [tickets, selectedDept, searchQuery]);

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
        password: newPassword
      });
      setShowCreateUser(false);
      setNewEmpId('');
      setNewName('');
      setNewMobile('');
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Control Header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', letterSpacing: '0.04em' }}>
            SYSTEM ADMINISTRATION &amp; ACCESS CONTROL
          </div>
          <h2 style={{ margin: '4px 0 4px', fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
            Institutional Governance Console
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
            Create role accounts directly (HOD, Principal, Facility Supervisor, Staff), control authorization, and monitor all departments.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'ANALYTICS', label: 'Analytics', Icon: BarChart3 },
            { id: 'USERS', label: `Users (${users.length})`, Icon: Users },
            { id: 'TICKETS', label: `Requisitions (${tickets.length})`, Icon: ClipboardList }
          ].map((tab) => {
            const IconComp = tab.Icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`btn small ${active ? '' : 'secondary'}`}
                onClick={() => onSelectTab && onSelectTab(tab.id)}
              >
                <IconComp size={14} aria-hidden="true" />
                <span className="tabular-nums">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="btn small green"
            onClick={() => {
              setUserFormError('');
              setShowCreateUser(true);
            }}
          >
            <UserPlus size={14} aria-hidden="true" />
            Create Role Account
          </button>
        </div>
      </div>

      {/* VIEW 1: ANALYTICS */}
      {activeTab === 'ANALYTICS' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            {[
              { label: 'Total Requisitions', value: stats.total, color: '#3730a3', Icon: ClipboardList },
              { label: 'Active in Workflow', value: stats.underHod + stats.atPrincipal + stats.atFacility, color: '#b45309', Icon: Clock },
              { label: `Resolved (${stats.resolutionRate}%)`, value: stats.resolved, color: '#15803d', Icon: CheckCircle2 },
              { label: 'Registered Accounts', value: users.length, color: '#0369a1', Icon: ShieldCheck }
            ].map((card) => {
              const IconComp = card.Icon;
              return (
                <div key={card.label} className="card stat" style={{ '--stat-color': card.color, cursor: 'default' }}>
                  <div className="stat-icon" aria-hidden="true">
                    <IconComp size={18} />
                  </div>
                  <h3 className="tabular-nums">{card.value}</h3>
                  <p>{card.label}</p>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
            {/* Department Workload Chart */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BarChart3 size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>All-Department Workload</h3>
                </div>
                {selectedDept !== 'ALL' && (
                  <button type="button" className="btn small secondary" onClick={() => setSelectedDept('ALL')}>
                    All Departments
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {deptAnalytics.map((d) => {
                  const pct = Math.round((d.total / maxDeptTotal) * 100);
                  const resolvedRatio = d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0;
                  const active = selectedDept === d.dept;
                  return (
                    <button
                      key={d.dept}
                      type="button"
                      onClick={() => {
                        setSelectedDept(active ? 'ALL' : d.dept);
                        if (!active && onSelectTab) onSelectTab('TICKETS');
                      }}
                      style={{
                        textAlign: 'left',
                        width: '100%',
                        border: `1px solid ${active ? 'var(--primary)' : 'transparent'}`,
                        background: active ? 'var(--primary-soft)' : 'transparent',
                        borderRadius: 10,
                        padding: '6px 8px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{d.shortName}</span>
                        <span className="tabular-nums" style={{ color: 'var(--muted)', fontWeight: 700 }}>
                          {d.resolved}/{d.total}
                        </span>
                      </div>
                      <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${d.total > 0 ? Math.max(6, pct) : 0}%`,
                            height: '100%',
                            background: 'var(--primary)',
                            borderRadius: 999,
                            overflow: 'hidden'
                          }}
                        >
                          <div style={{ width: `${resolvedRatio}%`, height: '100%', background: '#15803d' }} />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SVG Donut + Urgency Bars */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <PieChart size={17} style={{ color: 'var(--primary)' }} aria-hidden="true" />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Workflow Stage Breakdown</h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                  <svg width="144" height="144" viewBox="0 0 144 144" role="img" aria-label="Workflow Stage Breakdown">
                    <circle
                      cx="72"
                      cy="72"
                      r={donutSegments.radius}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="16"
                    />
                    {donutSegments.sum > 0 &&
                      donutSegments.arcs.map((seg) =>
                        seg.length > 0 ? (
                          <circle
                            key={seg.label}
                            cx="72"
                            cy="72"
                            r={donutSegments.radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="16"
                            strokeDasharray={`${seg.length} ${donutSegments.circumference}`}
                            strokeDashoffset={-seg.offset}
                            transform="rotate(-90 72 72)"
                          />
                        ) : null
                      )}
                    <text x="72" y="68" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
                      {stats.total}
                    </text>
                    <text x="72" y="86" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
                      Total
                    </text>
                  </svg>

                  <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {donutSegments.arcs.map((seg) => (
                      <div key={seg.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--ink)' }}>
                          <span style={{ width: 10, height: 10, borderRadius: 3, background: seg.color }} aria-hidden="true" />
                          {seg.label}
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 800, color: 'var(--muted)' }}>
                          {seg.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                <h4 style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 800 }}>Urgency Classification</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {urgencyStats.map((u) => (
                    <div key={u.key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, color: u.color }}>{u.key}</span>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--muted)' }}>
                          {u.count} ({u.pct}%)
                        </span>
                      </div>
                      <div style={{ height: 7, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${u.pct}%`, height: '100%', background: u.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* VIEW 2: USERS & AUTHORIZATION */}
      {activeTab === 'USERS' && (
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
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
              Institutional User Directory ({filteredUsers.length})
            </h3>
            <div style={{ position: 'relative', width: 250 }}>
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
          </div>

          {filteredUsers.length === 0 ? (
            <div className="empty">No registered user accounts found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>EMPLOYEE ID</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>NAME &amp; CONTACT</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DEPARTMENT</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>ASSIGNED ROLE</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>ACCESS</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.employeeId} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                          {u.employeeId}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{u.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {u.mobile || u.email}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12 }}>{u.department}</td>
                      <td style={{ padding: '12px 16px' }}>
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
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          type="button"
                          onClick={() => onUpdateUser(u.employeeId, { authorized: !u.authorized })}
                          style={{
                            border: 'none',
                            borderRadius: 999,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 700,
                            background: u.authorized ? 'rgba(21, 128, 61, 0.12)' : 'rgba(220, 38, 38, 0.12)',
                            color: u.authorized ? '#15803d' : '#dc2626'
                          }}
                        >
                          {u.authorized ? 'Authorized' : 'Suspended'}
                        </button>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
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
                            style={{ color: '#dc2626' }}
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: ALL REQUISITIONS REGISTER */}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                All Requisitions Register ({filteredTickets.length})
              </h3>
              {selectedDept !== 'ALL' && (
                <button type="button" className="btn small secondary" onClick={() => setSelectedDept('ALL')}>
                  {selectedDept} ×
                </button>
              )}
            </div>

            <div style={{ position: 'relative', width: 250 }}>
              <input
                type="text"
                className="input"
                aria-label="Search requisitions register"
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
          </div>

          {filteredTickets.length === 0 ? (
            <div className="empty">No requisitions recorded in the system yet.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid var(--line)' }}>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>TICKET</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DEPARTMENT</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>PARTICULARS</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>STATUS</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)' }}>DATE</th>
                    <th style={{ padding: '11px 16px', fontSize: 11, fontWeight: 800, color: 'var(--muted)', textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div className="mono" style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 12.5 }}>
                          {t.id}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{t.requesterName}</div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 12 }}>{t.department}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 700 }}>{t.items?.[0]?.particulars}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t.items?.[0]?.location}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className={`status-pill ${t.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--muted)', fontSize: 12 }} className="tabular-nums">
                        {t.date}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="btn small secondary" onClick={() => onOpenTicket(t)}>
                            Manage
                          </button>
                          <button
                            type="button"
                            className="btn small secondary"
                            onClick={() => onOpenPrint(t)}
                            aria-label={`Print official slip for ${t.id}`}
                          >
                            <Printer size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn small secondary"
                            style={{ color: '#dc2626' }}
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
          )}
        </div>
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
                  borderRadius: 10,
                  background: 'rgba(220, 38, 38, 0.08)',
                  color: '#dc2626',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 14
                }}
              >
                {userFormError}
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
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

              <div style={{ marginBottom: 12 }}>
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

              <div style={{ marginBottom: 12 }}>
                <label htmlFor="admin-new-dept" className="form-label">Department / Section</label>
                <select
                  id="admin-new-dept"
                  className="input"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  required
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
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
                  borderRadius: 10,
                  background: 'rgba(220, 38, 38, 0.08)',
                  color: '#dc2626',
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
