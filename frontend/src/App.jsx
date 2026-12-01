import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_TECHNICIANS, DEPARTMENTS, FACILITY_CATEGORIES } from './data/initialData';
import { api, clearAuthToken, setAuthToken } from './services/api';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProfileSettingsView from './components/ProfileSettingsView';
import RequisitionWorkspace from './components/RequisitionWorkspace';
import TicketDetailView from './components/TicketDetailView';
import AtriaFormSlip from './components/AtriaFormSlip';
import { printSlipElement } from './utils/printSlip';
import { downloadRequisitionPdf } from './utils/pdfSlip';
import StaffDashboard from './dashboards/StaffDashboard';
import HodDashboard from './dashboards/HodDashboard';
import PrincipalDashboard from './dashboards/PrincipalDashboard';
import FacilitySupervisorDashboard from './dashboards/FacilitySupervisorDashboard';
import AccountsDashboard from './dashboards/AccountsDashboard';
import AdminDashboard from './dashboards/AdminDashboard';

const EASE_OUT = [0.23, 1, 0.32, 1];

const FALLBACK_SETTINGS = {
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
  adminPortalPinProtected: false,
  defaultPriority: 'Normal',
  departments: DEPARTMENTS,
  categories: FACILITY_CATEGORIES,
  technicians: DEFAULT_TECHNICIANS,
  supportContacts: {
    facilityDeskName: 'Facility Maintenance Desk',
    facilityDeskPhone: '',
    facilityDeskEmail: '',
    accountsDeskPhone: '',
    accountsDeskEmail: '',
    principalOfficePhone: '',
    principalOfficeEmail: '',
    emergencyPhone: '',
    campusHours: 'Mon–Sat · 8:30 AM – 5:30 PM'
  }
};

function darkenHex(hex, amount = 0.14) {
  const clean = String(hex || '#3730a3').replace('#', '');
  if (clean.length !== 6) return '#312e81';
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function lightenHex(hex, amount = 0.18) {
  const clean = String(hex || '#3730a3').replace('#', '');
  if (clean.length !== 6) return '#6366f1';
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexToRgba(hex, alpha = 0.1) {
  const clean = String(hex || '#3730a3').replace('#', '');
  if (clean.length !== 6) return `rgba(55, 48, 163, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function App() {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [contactsData, setContactsData] = useState({
    directory: [],
    supportContacts: FALLBACK_SETTINGS.supportContacts
  });

  const [activeSection, setActiveSection] = useState('OVERVIEW');
  const [returnSection, setReturnSection] = useState('OVERVIEW');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [draftTicket, setDraftTicket] = useState(null);
  const [printQueueTicket, setPrintQueueTicket] = useState(null);
  const printHostRef = useRef(null);

  const [toasts, setToasts] = useState([]);

  // Apply live UI theme, accent color, density, corner radius, and document title
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.themeMode === 'dark');
    root.setAttribute('data-density', settings.density || 'comfortable');
    root.setAttribute('data-radius', settings.surfaceRadius || 'rounded');
    const accent = settings.accentColor || '#3730a3';
    root.style.setProperty('--primary', accent);
    root.style.setProperty('--primary-light', lightenHex(accent, 0.22));
    root.style.setProperty('--primary-hover', darkenHex(accent, 0.16));
    root.style.setProperty('--primary-deep', darkenHex(accent, 0.34));
    root.style.setProperty('--primary-soft', hexToRgba(accent, settings.themeMode === 'dark' ? 0.22 : 0.09));
    root.style.setProperty('--primary-glow', hexToRgba(accent, 0.42));
    document.title = `${settings.portalName || 'Atria FacilityCare'} — Maintenance OS`;
  }, [settings]);

  // Execute isolated print (or PDF fallback when embedded inside sandboxed preview frame)
  useEffect(() => {
    if (!printQueueTicket) return;
    if (window.self !== window.top) {
      downloadRequisitionPdf(printQueueTicket, settings);
      setPrintQueueTicket(null);
      return;
    }
    const raf = requestAnimationFrame(() => {
      const sheet = printHostRef.current?.querySelector('.atria-slip-sheet');
      if (sheet) {
        printSlipElement(sheet, `Requisition-${printQueueTicket.id}`);
      }
      setPrintQueueTicket(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [printQueueTicket, settings]);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const loadWorkspaceData = useCallback(async (user) => {
    const [ticketsRes, contactsRes] = await Promise.all([
      api.listTickets(),
      api.getContacts().catch(() => null)
    ]);
    setTickets(ticketsRes.tickets || []);
    if (contactsRes) {
      setContactsData({
        directory: contactsRes.directory || [],
        supportContacts: contactsRes.supportContacts || FALLBACK_SETTINGS.supportContacts
      });
    }

    if (user.role === 'FACILITY_SUPERVISOR' || user.role === 'ADMIN') {
      try {
        const schedRes = await api.listSchedules();
        setSchedules(schedRes.schedules || []);
      } catch {
        setSchedules([]);
      }
    } else {
      setSchedules([]);
    }

    if (user.role === 'ADMIN') {
      const [usersRes, logsRes] = await Promise.all([
        api.listUsers(),
        api.listAuditLogs().catch(() => ({ logs: [] }))
      ]);
      setUsers(usersRes.users || []);
      setAuditLogs(logsRes.logs || []);
    } else {
      setUsers([]);
      setAuditLogs([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const settingsRes = await api.getSettings();
        if (active && settingsRes.settings) {
          setSettings(settingsRes.settings);
        }
      } catch {
        // Fallback defaults remain active
      }

      try {
        const res = await api.restoreSession();
        if (!active || !res.user) return;
        setCurrentUser(res.user);
        setActiveSection(res.user.role === 'ADMIN' ? 'ANALYTICS' : 'OVERVIEW');
        await loadWorkspaceData(res.user);
      } catch {
        // No active session cookie
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  // Real-time background polling (25s when tab visible)
  useEffect(() => {
    if (!currentUser) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadWorkspaceData(currentUser).catch(() => {});
      }
    }, 25000);
    return () => clearInterval(timer);
  }, [currentUser, loadWorkspaceData]);

  const handleRefreshData = async () => {
    if (!currentUser || syncing) return;
    setSyncing(true);
    try {
      const [settingsRes] = await Promise.all([
        api.getSettings().catch(() => null),
        loadWorkspaceData(currentUser)
      ]);
      if (settingsRes?.settings) {
        setSettings(settingsRes.settings);
      }
      pushToast('Workspace synced');
    } catch {
      pushToast('Unable to sync workspace right now', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleSelectSection = (nextSection) => {
    if (nextSection !== 'VIEW_TICKET') {
      setSelectedTicketId(null);
    }
    if (nextSection === 'NEW_REQUEST') {
      setDraftTicket(null);
    }
    setActiveSection(nextSection);
  };

  const handleOpenTicketView = (ticket) => {
    if (!ticket) return;
    if (activeSection !== 'VIEW_TICKET' && activeSection !== 'NEW_REQUEST') {
      setReturnSection(activeSection);
    }
    setSelectedTicketId(ticket.id);
    setActiveSection('VIEW_TICKET');
  };

  const handleResubmitDraft = (ticket) => {
    if (!ticket) return;
    setDraftTicket({
      department: ticket.department,
      category: ticket.category,
      priority: ticket.priority,
      requesterMobile: ticket.requesterMobile || '',
      items: ticket.items?.length ? ticket.items.map((it) => ({ ...it })) : []
    });
    setSelectedTicketId(null);
    setActiveSection('NEW_REQUEST');
    pushToast(`Loaded ${ticket.id} as editable draft`);
  };

  const handleDownloadPdf = useCallback(
    (ticket) => {
      if (!ticket) return;
      downloadRequisitionPdf(ticket, settings);
      pushToast(`Saved ${ticket.id}.pdf`);
    },
    [settings, pushToast]
  );

  const handleLoginSuccess = async (employeeId, password) => {
    const res = await api.login(employeeId, password);
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setActiveSection(res.user.role === 'ADMIN' ? 'ANALYTICS' : 'OVERVIEW');
    await loadWorkspaceData(res.user);
    pushToast(`Signed in as ${res.user.name}`);
  };

  const handleRegisterStaff = async (payload) => {
    const res = await api.registerStaff(payload);
    pushToast(`Staff account created for ${res.user.employeeId}`);
    return res.user;
  };

  const handleAdminPortalAccess = async (pin) => {
    try {
      const res = await api.openAdminPortal(pin);
      setAuthToken(res.token);
      setCurrentUser(res.user);
      setActiveSection('ANALYTICS');
      await loadWorkspaceData(res.user);
      pushToast('Admin Portal opened');
    } catch (err) {
      if (err.requiresPin) {
        throw err;
      }
      pushToast(err.message || 'Unable to open Admin Portal', 'error');
      throw err;
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local session regardless
    }
    clearAuthToken();
    setCurrentUser(null);
    setTickets([]);
    setUsers([]);
    setSchedules([]);
    setAuditLogs([]);
    setContactsData({ directory: [], supportContacts: FALLBACK_SETTINGS.supportContacts });
    setSelectedTicketId(null);
    setDraftTicket(null);
    setPrintQueueTicket(null);
    setMobileMenuOpen(false);
  };

  const refreshContacts = useCallback(() => {
    api
      .getContacts()
      .then((res) => {
        setContactsData({
          directory: res.directory || [],
          supportContacts: res.supportContacts || FALLBACK_SETTINGS.supportContacts
        });
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setCurrentUser(res.user);
    if (res.user.role === 'ADMIN') {
      const usersRes = await api.listUsers();
      setUsers(usersRes.users || []);
    }
    refreshContacts();
    pushToast('Profile & photo saved');
  };

  const handleSaveSettings = async (payload) => {
    const res = await api.updateSettings(payload);
    setSettings(res.settings);
    refreshContacts();
    if (currentUser?.role === 'ADMIN') {
      api.listAuditLogs().then((r) => setAuditLogs(r.logs || [])).catch(() => {});
    }
    pushToast('Project & UI settings updated');
  };

  const handleResetSettings = async () => {
    const res = await api.resetSettings();
    setSettings(res.settings);
    refreshContacts();
    if (currentUser?.role === 'ADMIN') {
      api.listAuditLogs().then((r) => setAuditLogs(r.logs || [])).catch(() => {});
    }
    pushToast('Settings restored to defaults');
  };

  const handleExportSnapshot = async () => {
    const res = await api.exportSnapshot();
    const json = JSON.stringify(res.snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `atria-facilitycare-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    api.listAuditLogs().then((r) => setAuditLogs(r.logs || [])).catch(() => {});
    pushToast('System JSON backup saved');
  };

  const handleCreateTicket = async (payload) => {
    const res = await api.createTicket(payload);
    setTickets((prev) => [res.ticket, ...prev]);
    setDraftTicket(null);
    setActiveSection('OVERVIEW');
    pushToast(`Requisition ${res.ticket.id} submitted`);
  };

  const handleHodDecision = async (id, payload) => {
    const res = await api.hodDecision(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    pushToast(
      payload.decision === 'REJECT'
        ? `Requisition ${id} rejected`
        : `Requisition ${id} approved & routed`
    );
  };

  const handleHodBulkApprove = async (payload) => {
    const res = await api.hodBulkApprove(payload);
    const updatedMap = new Map((res.tickets || []).map((t) => [t.id, t]));
    setTickets((prev) => prev.map((t) => updatedMap.get(t.id) || t));
    pushToast(`Bulk approved ${res.approvedCount || updatedMap.size} requisitions to Facility`);
  };

  const handlePrincipalDecision = async (id, payload) => {
    const res = await api.principalDecision(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    pushToast(
      payload.decision === 'REJECT'
        ? `Requisition ${id} declined`
        : `Requisition ${id} sanctioned & sent to Facility`
    );
  };

  const handleFacilityStatus = async (id, payload) => {
    const res = await api.facilityStatus(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    pushToast(`Requisition ${id} marked ${res.ticket.status}`);
  };

  const handleVerifyTicket = async (id, payload) => {
    const res = await api.verifyTicket(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    pushToast(
      payload.rating === 'Not Satisfactory'
        ? `Requisition ${id} reopened for Facility rework`
        : `Requisition ${id} verified as Satisfactory`
    );
  };

  const handleAccountsDisbursement = async (id, payload) => {
    const res = await api.accountsDisbursement(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    pushToast(`Accounts / disbursement updated for ${id}`);
  };

  const handleDeleteTicket = async (id) => {
    await api.deleteTicket(id);
    setTickets((prev) => prev.filter((t) => t.id !== id));
    if (selectedTicketId === id) {
      setSelectedTicketId(null);
      setActiveSection(returnSection || 'TICKETS');
    }
    pushToast(`Requisition ${id} deleted`);
  };

  const handleCreateSchedule = async (payload) => {
    const res = await api.createSchedule(payload);
    setSchedules((prev) => [res.schedule, ...prev]);
    pushToast(`Preventive schedule "${res.schedule.title}" added`);
  };

  const handleTriggerSchedule = async (id) => {
    const res = await api.triggerSchedule(id);
    if (res.ticket) {
      setTickets((prev) => [res.ticket, ...prev]);
    }
    if (res.schedule) {
      setSchedules((prev) => prev.map((s) => (s.id === id ? res.schedule : s)));
    }
    pushToast(`Work order ${res.ticket?.id || ''} dispatched from schedule`);
  };

  const handleDeleteSchedule = async (id) => {
    await api.deleteSchedule(id);
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    pushToast('Preventive schedule removed');
  };

  const handleCreateUser = async (payload) => {
    const res = await api.createUser(payload);
    setUsers((prev) => [res.user, ...prev]);
    refreshContacts();
    pushToast(`Account ${res.user.employeeId} (${res.user.role}) created`);
  };

  const handleUpdateUser = async (employeeId, payload) => {
    const res = await api.updateUser(employeeId, payload);
    setUsers((prev) =>
      prev.map((u) => (u.employeeId === res.user.employeeId ? res.user : u))
    );
    refreshContacts();
    pushToast(`Updated ${res.user.employeeId}`);
  };

  const handleDeleteUser = async (employeeId) => {
    await api.deleteUser(employeeId);
    setUsers((prev) => prev.filter((u) => u.employeeId !== employeeId));
    refreshContacts();
    pushToast(`Removed account ${employeeId}`);
  };

  const selectedTicket = useMemo(() => {
    if (!selectedTicketId) return null;
    return tickets.find((t) => t.id === selectedTicketId) || null;
  }, [tickets, selectedTicketId]);

  const pendingCount = useMemo(() => {
    if (!currentUser) return 0;
    if (currentUser.role === 'HOD') {
      return tickets.filter(
        (t) => t.department === currentUser.department && t.status === 'Submitted to HOD'
      ).length;
    }
    if (currentUser.role === 'PRINCIPAL') {
      return tickets.filter((t) => t.status === 'HOD Approved - Sent to Principal').length;
    }
    if (currentUser.role === 'FACILITY_SUPERVISOR') {
      return tickets.filter(
        (t) =>
          t.status === 'HOD Approved - Sent to Facility' ||
          t.status === 'Direct Request to Facility'
      ).length;
    }
    if (currentUser.role === 'ACCOUNTS') {
      return tickets.filter((t) => t.status === 'Resolved' && !t.accountsAction?.verified).length;
    }
    if (currentUser.role === 'STAFF') {
      return tickets.filter(
        (t) =>
          t.requesterId === currentUser.employeeId &&
          t.status === 'Resolved' &&
          !t.verificationAction?.rating
      ).length;
    }
    return 0;
  }, [currentUser, tickets]);

  const pageTitle = useMemo(() => {
    if (!currentUser) return settings.portalName || 'Atria FacilityCare';
    if (activeSection === 'PROFILE') return 'Profile & Photo Settings';
    if (activeSection === 'NEW_REQUEST') {
      return currentUser.role === 'PRINCIPAL' ? 'Direct Facility Work Order' : 'Raise Maintenance Requisition';
    }
    if (activeSection === 'VIEW_TICKET' && selectedTicket) {
      return `Requisition Form · ${selectedTicket.id}`;
    }
    if (currentUser.role === 'ADMIN') {
      if (activeSection === 'USERS') return 'Users & Role Authorization';
      if (activeSection === 'TICKETS') return 'All Requisitions Register';
      if (activeSection === 'AUDIT') return 'Security & Workflow Audit Log';
      if (activeSection === 'SETTINGS') return 'Project, Security & UI Settings';
      return 'Institutional Analytics';
    }
    if (currentUser.role === 'PRINCIPAL') return 'Campus Analytics';
    if (currentUser.role === 'HOD') return 'Department HOD Review Desk';
    if (currentUser.role === 'FACILITY_SUPERVISOR') return 'Facility Execution & Schedules';
    if (currentUser.role === 'ACCOUNTS') return 'Accounts & Bill Verification';
    return 'My Requisitions';
  }, [currentUser, activeSection, selectedTicket, settings.portalName]);

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          background: 'var(--bg)',
          color: 'var(--muted)',
          fontSize: 13,
          fontWeight: 600
        }}
      >
        Loading {settings.portalName}...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthPage
          settings={settings}
          onLoginSuccess={handleLoginSuccess}
          onRegisterStaff={handleRegisterStaff}
          onAdminPortalAccess={handleAdminPortalAccess}
        />
        <div className="toast-wrap" aria-live="polite">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                className="toast"
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
              >
                {toast.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </>
    );
  }

  const adminTab = ['ANALYTICS', 'USERS', 'TICKETS', 'AUDIT', 'SETTINGS'].includes(activeSection)
    ? activeSection
    : 'ANALYTICS';

  return (
    <div className="app-shell">
      <Sidebar
        currentUser={currentUser}
        settings={settings}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onLogout={handleLogout}
        pendingCount={pendingCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Navbar
          currentUser={currentUser}
          tickets={tickets}
          pageTitle={pageTitle}
          syncing={syncing}
          onRefreshData={handleRefreshData}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
          onOpenTicket={handleOpenTicketView}
        />

        <div className="main-content-pad">
          {activeSection === 'PROFILE' ? (
            <ProfileSettingsView currentUser={currentUser} onSaveProfile={handleSaveProfile} />
          ) : activeSection === 'NEW_REQUEST' ? (
            <RequisitionWorkspace
              currentUser={currentUser}
              settings={settings}
              initialDraft={draftTicket}
              onCancel={() => {
                setDraftTicket(null);
                setActiveSection('OVERVIEW');
              }}
              onSubmit={handleCreateTicket}
            />
          ) : activeSection === 'VIEW_TICKET' && selectedTicket ? (
            <TicketDetailView
              ticket={selectedTicket}
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              onBack={() => {
                setSelectedTicketId(null);
                setActiveSection(
                  currentUser.role === 'ADMIN' && !['ANALYTICS', 'USERS', 'TICKETS', 'AUDIT', 'SETTINGS'].includes(returnSection)
                    ? 'TICKETS'
                    : returnSection || (currentUser.role === 'ADMIN' ? 'TICKETS' : 'OVERVIEW')
                );
              }}
              onHodDecision={handleHodDecision}
              onPrincipalDecision={handlePrincipalDecision}
              onFacilityStatus={handleFacilityStatus}
              onVerifyTicket={handleVerifyTicket}
              onAccountsDisbursement={handleAccountsDisbursement}
              onResubmitDraft={handleResubmitDraft}
            />
          ) : currentUser.role === 'ADMIN' ? (
            <AdminDashboard
              activeTab={adminTab}
              onSelectTab={handleSelectSection}
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              onOpenSettings={() => handleSelectSection('SETTINGS')}
              onSaveSettings={handleSaveSettings}
              onResetSettings={handleResetSettings}
              onExportSnapshot={handleExportSnapshot}
              tickets={tickets}
              users={users}
              auditLogs={auditLogs}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onOpenTicket={handleOpenTicketView}
              onDeleteTicket={handleDeleteTicket}
              onDownloadPdf={handleDownloadPdf}
            />
          ) : currentUser.role === 'PRINCIPAL' ? (
            <PrincipalDashboard
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onDownloadPdf={handleDownloadPdf}
            />
          ) : currentUser.role === 'HOD' ? (
            <HodDashboard
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onDownloadPdf={handleDownloadPdf}
              onHodBulkApprove={handleHodBulkApprove}
            />
          ) : currentUser.role === 'FACILITY_SUPERVISOR' ? (
            <FacilitySupervisorDashboard
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              tickets={tickets}
              schedules={schedules}
              onOpenTicket={handleOpenTicketView}
              onFacilityStatus={handleFacilityStatus}
              onDownloadPdf={handleDownloadPdf}
              onCreateSchedule={handleCreateSchedule}
              onTriggerSchedule={handleTriggerSchedule}
              onDeleteSchedule={handleDeleteSchedule}
            />
          ) : currentUser.role === 'ACCOUNTS' ? (
            <AccountsDashboard
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onDownloadPdf={handleDownloadPdf}
            />
          ) : (
            <StaffDashboard
              currentUser={currentUser}
              settings={settings}
              contactsData={contactsData}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onDeleteTicket={handleDeleteTicket}
              onDownloadPdf={handleDownloadPdf}
              onResubmitDraft={handleResubmitDraft}
            />
          )}
        </div>
      </main>

      {/* Off-screen Slip Renderer if top-level native print is ever invoked */}
      {printQueueTicket && (
        <div
          ref={printHostRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-99999px',
            top: 0,
            width: '794px',
            pointerEvents: 'none'
          }}
        >
          <AtriaFormSlip data={printQueueTicket} settings={settings} />
        </div>
      )}

      <div className="toast-wrap no-print" aria-live="polite">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className="toast"
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
