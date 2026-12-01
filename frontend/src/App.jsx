import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DEPARTMENTS, FACILITY_CATEGORIES } from './data/initialData';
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
import AdminDashboard from './dashboards/AdminDashboard';

const EASE_OUT = [0.23, 1, 0.32, 1];

const FALLBACK_SETTINGS = {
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
  departments: DEPARTMENTS,
  categories: FACILITY_CATEGORIES
};

function darkenHex(hex, amount = 0.14) {
  const clean = String(hex || '#3730a3').replace('#', '');
  if (clean.length !== 6) return '#312e81';
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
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
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);

  const [activeSection, setActiveSection] = useState('OVERVIEW');
  const [returnSection, setReturnSection] = useState('OVERVIEW');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedTicketId, setSelectedTicketId] = useState(null);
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
    root.style.setProperty('--primary-hover', darkenHex(accent, 0.15));
    root.style.setProperty('--primary-soft', hexToRgba(accent, settings.themeMode === 'dark' ? 0.2 : 0.09));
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
    const ticketsRes = await api.listTickets();
    setTickets(ticketsRes.tickets || []);

    if (user.role === 'ADMIN') {
      const usersRes = await api.listUsers();
      setUsers(usersRes.users || []);
    } else {
      setUsers([]);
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

  const handleSelectSection = (nextSection) => {
    if (nextSection !== 'VIEW_TICKET') {
      setSelectedTicketId(null);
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

  const handleDownloadPdf = useCallback(
    (ticket) => {
      if (!ticket) return;
      downloadRequisitionPdf(ticket, settings);
      pushToast(`Saved ${ticket.id}.pdf`);
    },
    [settings, pushToast]
  );

  const handlePrintTicket = useCallback(
    (ticket) => {
      if (!ticket) return;
      if (window.self !== window.top) {
        downloadRequisitionPdf(ticket, settings);
        pushToast(`Saved ${ticket.id}.pdf`);
        return;
      }
      setPrintQueueTicket(ticket);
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

  const handleAdminPortalAccess = async () => {
    try {
      const res = await api.openAdminPortal();
      setAuthToken(res.token);
      setCurrentUser(res.user);
      setActiveSection('ANALYTICS');
      await loadWorkspaceData(res.user);
      pushToast('Admin Portal opened');
    } catch (err) {
      pushToast(err.message || 'Unable to open Admin Portal', 'error');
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
    setSelectedTicketId(null);
    setPrintQueueTicket(null);
    setMobileMenuOpen(false);
  };

  const handleSaveProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setCurrentUser(res.user);
    if (res.user.role === 'ADMIN') {
      const usersRes = await api.listUsers();
      setUsers(usersRes.users || []);
    }
    pushToast('Profile & photo saved');
  };

  const handleSaveSettings = async (payload) => {
    const res = await api.updateSettings(payload);
    setSettings(res.settings);
    pushToast('Project & UI settings updated');
  };

  const handleResetSettings = async () => {
    const res = await api.resetSettings();
    setSettings(res.settings);
    pushToast('Settings restored to defaults');
  };

  const handleCreateTicket = async (payload) => {
    const res = await api.createTicket(payload);
    setTickets((prev) => [res.ticket, ...prev]);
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

  const handleDeleteTicket = async (id) => {
    await api.deleteTicket(id);
    setTickets((prev) => prev.filter((t) => t.id !== id));
    if (selectedTicketId === id) {
      setSelectedTicketId(null);
      setActiveSection(returnSection || 'TICKETS');
    }
    pushToast(`Requisition ${id} deleted`);
  };

  const handleCreateUser = async (payload) => {
    const res = await api.createUser(payload);
    setUsers((prev) => [res.user, ...prev]);
    pushToast(`Account ${res.user.employeeId} (${res.user.role}) created`);
  };

  const handleUpdateUser = async (employeeId, payload) => {
    const res = await api.updateUser(employeeId, payload);
    setUsers((prev) =>
      prev.map((u) => (u.employeeId === res.user.employeeId ? res.user : u))
    );
    pushToast(`Updated ${res.user.employeeId}`);
  };

  const handleDeleteUser = async (employeeId) => {
    await api.deleteUser(employeeId);
    setUsers((prev) => prev.filter((u) => u.employeeId !== employeeId));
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
      if (activeSection === 'SETTINGS') return 'Project & UI Settings';
      return 'Institutional Analytics';
    }
    if (currentUser.role === 'PRINCIPAL') return 'Campus Analytics';
    if (currentUser.role === 'HOD') return 'Department HOD Review Desk';
    if (currentUser.role === 'FACILITY_SUPERVISOR') return 'Facility Execution Queue';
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

  const adminTab = ['ANALYTICS', 'USERS', 'TICKETS', 'SETTINGS'].includes(activeSection)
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
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
          onOpenTicket={handleOpenTicketView}
        />

        <div className="main-content-pad" style={{ padding: '24px', flex: 1 }}>
          {activeSection === 'PROFILE' ? (
            <ProfileSettingsView currentUser={currentUser} onSaveProfile={handleSaveProfile} />
          ) : activeSection === 'NEW_REQUEST' ? (
            <RequisitionWorkspace
              currentUser={currentUser}
              settings={settings}
              onCancel={() => setActiveSection('OVERVIEW')}
              onSubmit={handleCreateTicket}
            />
          ) : activeSection === 'VIEW_TICKET' && selectedTicket ? (
            <TicketDetailView
              ticket={selectedTicket}
              currentUser={currentUser}
              settings={settings}
              onBack={() => {
                setSelectedTicketId(null);
                setActiveSection(
                  currentUser.role === 'ADMIN' && !['ANALYTICS', 'USERS', 'TICKETS', 'SETTINGS'].includes(returnSection)
                    ? 'TICKETS'
                    : returnSection || (currentUser.role === 'ADMIN' ? 'TICKETS' : 'OVERVIEW')
                );
              }}
              onHodDecision={handleHodDecision}
              onPrincipalDecision={handlePrincipalDecision}
              onFacilityStatus={handleFacilityStatus}
            />
          ) : currentUser.role === 'ADMIN' ? (
            <AdminDashboard
              activeTab={adminTab}
              onSelectTab={handleSelectSection}
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onResetSettings={handleResetSettings}
              tickets={tickets}
              users={users}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onOpenTicket={handleOpenTicketView}
              onDeleteTicket={handleDeleteTicket}
              onOpenPrint={handlePrintTicket}
            />
          ) : currentUser.role === 'PRINCIPAL' ? (
            <PrincipalDashboard
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onOpenPrint={handlePrintTicket}
            />
          ) : currentUser.role === 'HOD' ? (
            <HodDashboard
              currentUser={currentUser}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onOpenPrint={handlePrintTicket}
            />
          ) : currentUser.role === 'FACILITY_SUPERVISOR' ? (
            <FacilitySupervisorDashboard
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onFacilityStatus={handleFacilityStatus}
              onOpenPrint={handlePrintTicket}
            />
          ) : (
            <StaffDashboard
              currentUser={currentUser}
              settings={settings}
              tickets={tickets}
              onOpenTicket={handleOpenTicketView}
              onDeleteTicket={handleDeleteTicket}
              onDownloadPdf={handleDownloadPdf}
            />
          )}
        </div>
      </main>

      {/* Off-screen Print Slip Renderer for direct row Print clicks */}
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
