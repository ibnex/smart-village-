import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';

import { LandingPage } from '../features/public/LandingPage';
import { RoleSelectionPage } from '../features/public/RoleSelectionPage';
import { CitizenRegisterPage } from '../features/public/CitizenRegisterPage';
import { OfficerRegisterPage } from '../features/public/OfficerRegisterPage';
import { LoginPage } from '../features/public/LoginPage';
import { AdminLoginPage } from '../features/public/AdminLoginPage';
import { OfficerStatusPage } from '../features/public/OfficerStatusPage';

import { CitizenDashboardPage } from '../features/citizen/CitizenDashboardPage';
import { CitizenVillageOverviewPage } from '../features/citizen/CitizenVillageOverviewPage';
import { CitizenStatisticsPage } from '../features/citizen/CitizenStatisticsPage';
import { CitizenFacilitiesPage } from '../features/citizen/CitizenFacilitiesPage';
import { AllVillageComplaintsPage } from '../features/citizen/AllVillageComplaintsPage';
import { RaiseComplaintPage } from '../features/citizen/RaiseComplaintPage';
import { MyComplaintsPage } from '../features/citizen/MyComplaintsPage';
import { CitizenComplaintDetailPage } from '../features/citizen/CitizenComplaintDetailPage';
import { CitizenProjectsPage } from '../features/citizen/CitizenProjectsPage';
import { CitizenProjectDetailPage } from '../features/citizen/CitizenProjectDetailPage';

import { OfficerDashboardPage } from '../features/officer/OfficerDashboardPage';
import { OfficerVillageOverviewPage } from '../features/officer/OfficerVillageOverviewPage';
import { OfficerComplaintsPage } from '../features/officer/OfficerComplaintsPage';
import { OfficerComplaintDetailPage } from '../features/officer/OfficerComplaintDetailPage';
import { OfficerProjectsPage } from '../features/officer/OfficerProjectsPage';
import { OfficerProjectFormPage } from '../features/officer/OfficerProjectFormPage';
import { OfficerProjectDetailPage } from '../features/officer/OfficerProjectDetailPage';
import { OfficerStatisticsPage } from '../features/officer/OfficerStatisticsPage';
import { OfficerCorrectionHistoryPage } from '../features/officer/OfficerCorrectionHistoryPage';

import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { LanguagePreferencesPage } from '../features/notifications/LanguagePreferencesPage';
import { AccountSecurityPage } from '../features/notifications/AccountSecurityPage';
import { AdminOfficerRequestsPage } from '../features/admin/AdminOfficerRequestsPage';

function RequireRole({ role, requireApprovedOfficer = false, children }) {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-secondary">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={role === 'super_admin' ? '/admin/login' : '/login'} replace />;
  }

  if (user.role !== role) {
    return <Navigate to="/" replace />;
  }

  if (role === 'officer' && requireApprovedOfficer && user.accountStatus !== 'approved') {
    return <Navigate to="/officer/status" replace />;
  }

  return children;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/roles" element={<RoleSelectionPage />} />
      <Route path="/register/citizen" element={<CitizenRegisterPage />} />
      <Route path="/register/officer" element={<OfficerRegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/officer/status"
        element={
          <RequireRole role="officer">
            <OfficerStatusPage />
          </RequireRole>
        }
      />

      {/* Citizen Routes */}
      <Route path="/citizen" element={<RequireRole role="citizen"><CitizenDashboardPage /></RequireRole>} />
      <Route path="/citizen/village" element={<RequireRole role="citizen"><CitizenVillageOverviewPage /></RequireRole>} />
      <Route path="/citizen/statistics" element={<RequireRole role="citizen"><CitizenStatisticsPage /></RequireRole>} />
      <Route path="/citizen/facilities" element={<RequireRole role="citizen"><CitizenFacilitiesPage /></RequireRole>} />
      <Route path="/citizen/complaints" element={<RequireRole role="citizen"><AllVillageComplaintsPage /></RequireRole>} />
      <Route path="/citizen/complaints/new" element={<RequireRole role="citizen"><RaiseComplaintPage /></RequireRole>} />
      <Route path="/citizen/my-complaints" element={<RequireRole role="citizen"><MyComplaintsPage /></RequireRole>} />
      <Route path="/citizen/complaints/:id" element={<RequireRole role="citizen"><CitizenComplaintDetailPage /></RequireRole>} />
      <Route path="/citizen/projects" element={<RequireRole role="citizen"><CitizenProjectsPage /></RequireRole>} />
      <Route path="/citizen/projects/:id" element={<RequireRole role="citizen"><CitizenProjectDetailPage /></RequireRole>} />
      <Route path="/citizen/notifications" element={<RequireRole role="citizen"><NotificationsPage role="citizen" /></RequireRole>} />
      <Route path="/citizen/language" element={<RequireRole role="citizen"><LanguagePreferencesPage role="citizen" /></RequireRole>} />
      <Route path="/citizen/account" element={<RequireRole role="citizen"><AccountSecurityPage role="citizen" /></RequireRole>} />

      {/* Approved Officer Routes */}
      <Route path="/officer" element={<RequireRole role="officer" requireApprovedOfficer><OfficerDashboardPage /></RequireRole>} />
      <Route path="/officer/village" element={<RequireRole role="officer" requireApprovedOfficer><OfficerVillageOverviewPage /></RequireRole>} />
      <Route path="/officer/complaints" element={<RequireRole role="officer" requireApprovedOfficer><OfficerComplaintsPage /></RequireRole>} />
      <Route path="/officer/complaints/:id" element={<RequireRole role="officer" requireApprovedOfficer><OfficerComplaintDetailPage /></RequireRole>} />
      <Route path="/officer/projects" element={<RequireRole role="officer" requireApprovedOfficer><OfficerProjectsPage /></RequireRole>} />
      <Route path="/officer/projects/new" element={<RequireRole role="officer" requireApprovedOfficer><OfficerProjectFormPage /></RequireRole>} />
      <Route path="/officer/projects/:id/edit" element={<RequireRole role="officer" requireApprovedOfficer><OfficerProjectFormPage /></RequireRole>} />
      <Route path="/officer/projects/:id" element={<RequireRole role="officer" requireApprovedOfficer><OfficerProjectDetailPage /></RequireRole>} />
      <Route path="/officer/statistics" element={<RequireRole role="officer" requireApprovedOfficer><OfficerStatisticsPage /></RequireRole>} />
      <Route path="/officer/statistics/history" element={<RequireRole role="officer" requireApprovedOfficer><OfficerCorrectionHistoryPage /></RequireRole>} />
      <Route path="/officer/notifications" element={<RequireRole role="officer" requireApprovedOfficer><NotificationsPage role="officer" /></RequireRole>} />
      <Route path="/officer/language" element={<RequireRole role="officer" requireApprovedOfficer><LanguagePreferencesPage role="officer" /></RequireRole>} />
      <Route path="/officer/account" element={<RequireRole role="officer" requireApprovedOfficer><AccountSecurityPage role="officer" /></RequireRole>} />

      {/* Super Admin Routes */}
      <Route path="/admin/requests" element={<RequireRole role="super_admin"><AdminOfficerRequestsPage /></RequireRole>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
