import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { api, clearAuthToken, setAuthToken } from './services/api';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProfileSettingsView from './components/ProfileSettingsView';
import RequisitionModal from './components/RequisitionModal';
import TicketDetailModal from './components/TicketDetailModal';
import PrintSlipModal from './components/PrintSlipModal';
import StaffDashboard from './dashboards/StaffDashboard';
import HodDashboard from './dashboards/HodDashboard';
import PrincipalDashboard from './dashboards/PrincipalDashboard';
import FacilitySupervisorDashboard from './dashboards/FacilitySupervisorDashboard';
import AdminDashboard from './dashboards/AdminDashboard';

const EASE_OUT = [0.23, 1, 0.32, 1];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState([]);

  const [activeSection, setActiveSection] = useState('OVERVIEW');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [printTicket, setPrintTicket] = useState(null);
  const [toasts, setToasts] = useState([]);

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
        const res = await api.restoreSession();
        if (!active || !res.user) return;
        setCurrentUser(res.user);
        setActiveSection(res.user.role === 'ADMIN' ? 'ANALYTICS' : 'OVERVIEW');
        await loadWorkspaceData(res.user);
      } catch {
        // No active session cookie; show sign-in view
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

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
    setPrintTicket(null);
    setShowNewRequestModal(false);
    setMobileMenuOpen(false);
  };

  const handleSaveProfile = async (payload) => {
    const res = await api.updateProfile(payload);
    setCurrentUser(res.user);
    if (res.user.role === 'ADMIN') {
      const usersRes = await api.listUsers();
      setUsers(usersRes.users || []);
    }
    pushToast('Profile settings saved');
  };

  const handleCreateTicket = async (payload) => {
    const res = await api.createTicket(payload);
    setTickets((prev) => [res.ticket, ...prev]);
    setShowNewRequestModal(false);
    pushToast(`Requisition ${res.ticket.id} submitted`);
  };

  const handleHodDecision = async (id, payload) => {
    const res = await api.hodDecision(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    setSelectedTicketId(null);
    pushToast(
      payload.decision === 'REJECT'
        ? `Requisition ${id} rejected`
        : `Requisition ${id} approved & routed`
    );
  };

  const handlePrincipalDecision = async (id, payload) => {
    const res = await api.principalDecision(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    setSelectedTicketId(null);
    pushToast(
      payload.decision === 'REJECT'
        ? `Requisition ${id} declined`
        : `Requisition ${id} sanctioned & sent to Facility`
    );
  };

  const handleFacilityStatus = async (id, payload) => {
    const res = await api.facilityStatus(id, payload);
    setTickets((prev) => prev.map((t) => (t.id === id ? res.ticket : t)));
    setSelectedTicketId(null);
    pushToast(`Requisition ${id} marked ${res.ticket.status}`);
  };

  const handleDeleteTicket = async (id) => {
    await api.deleteTicket(id);
    setTickets((prev) => prev.filter((t) => t.id !== id));
    if (selectedTicketId === id) setSelectedTicketId(null);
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
    if (!currentUser) return 'Atria FacilityCare';
    if (activeSection === 'PROFILE') return 'Profile & Account Settings';
    if (currentUser.role === 'ADMIN') {
      if (activeSection === 'USERS') return 'Users & Role Authorization';
      if (activeSection === 'TICKETS') return 'All Requisitions Register';
      return 'Department Analytics';
    }
    if (currentUser.role === 'PRINCIPAL') return 'Principal Analytics & Direct Orders';
    if (currentUser.role === 'HOD') return 'Department HOD Review Desk';
    if (currentUser.role === 'FACILITY_SUPERVISOR') return 'Facility Execution Queue';
    return 'My Maintenance Requisitions';
  }, [currentUser, activeSection]);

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
        Loading Atria FacilityCare...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthPage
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

  return (
    <div className="app-shell">
      <Sidebar
        currentUser={currentUser}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onOpenNewRequest={() => setShowNewRequestModal(true)}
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
          onOpenNewRequest={() => setShowNewRequestModal(true)}
          onOpenTicket={(t) => setSelectedTicketId(t.id)}
        />

        <div style={{ padding: '24px', flex: 1 }}>
          {activeSection === 'PROFILE' ? (
            <ProfileSettingsView currentUser={currentUser} onSaveProfile={handleSaveProfile} />
          ) : currentUser.role === 'ADMIN' ? (
            <AdminDashboard
              activeTab={activeSection === 'ANALYTICS' || activeSection === 'USERS' || activeSection === 'TICKETS' ? activeSection : 'ANALYTICS'}
              onSelectTab={setActiveSection}
              tickets={tickets}
              users={users}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onOpenTicket={(t) => setSelectedTicketId(t.id)}
              onDeleteTicket={handleDeleteTicket}
              onOpenPrint={(t) => setPrintTicket(t)}
            />
          ) : currentUser.role === 'PRINCIPAL' ? (
            <PrincipalDashboard
              tickets={tickets}
              onOpenNewRequest={() => setShowNewRequestModal(true)}
              onOpenTicket={(t) => setSelectedTicketId(t.id)}
              onOpenPrint={(t) => setPrintTicket(t)}
            />
          ) : currentUser.role === 'HOD' ? (
            <HodDashboard
              currentUser={currentUser}
              tickets={tickets}
              onOpenTicket={(t) => setSelectedTicketId(t.id)}
              onOpenPrint={(t) => setPrintTicket(t)}
            />
          ) : currentUser.role === 'FACILITY_SUPERVISOR' ? (
            <FacilitySupervisorDashboard
              tickets={tickets}
              onOpenTicket={(t) => setSelectedTicketId(t.id)}
              onFacilityStatus={handleFacilityStatus}
              onOpenPrint={(t) => setPrintTicket(t)}
            />
          ) : (
            <StaffDashboard
              currentUser={currentUser}
              tickets={tickets}
              onOpenNewRequest={() => setShowNewRequestModal(true)}
              onOpenTicket={(t) => setSelectedTicketId(t.id)}
              onOpenPrint={(t) => setPrintTicket(t)}
            />
          )}
        </div>
      </main>

      <AnimatePresence>
        {showNewRequestModal && (
          <RequisitionModal
            currentUser={currentUser}
            onClose={() => setShowNewRequestModal(false)}
            onSubmit={handleCreateTicket}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedTicket && (
          <TicketDetailModal
            ticket={selectedTicket}
            currentUser={currentUser}
            onClose={() => setSelectedTicketId(null)}
            onHodDecision={handleHodDecision}
            onPrincipalDecision={handlePrincipalDecision}
            onFacilityStatus={handleFacilityStatus}
            onOpenPrint={(t) => setPrintTicket(t)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {printTicket && (
          <PrintSlipModal ticket={printTicket} onClose={() => setPrintTicket(null)} />
        )}
      </AnimatePresence>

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
    </div>
  );
}
