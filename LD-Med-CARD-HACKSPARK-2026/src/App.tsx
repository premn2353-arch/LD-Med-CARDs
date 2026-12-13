import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, type UserRole } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { LandingPage } from './pages/public/LandingPage';
import {
  AboutPage,
  ContactPage,
  EmergencyViewPage,
  FeaturesPage,
  HowItWorksPage,
} from './pages/public/PublicSubpages';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import {
  PatientAllergiesPage,
  PatientDashboardPage,
  PatientHistoryPage,
  PatientMediIdPage,
  PatientPrescriptionsPage,
  PatientProfilePage,
} from './pages/patient/PatientPortalCore';
import {
  PatientAccessHistoryPage,
  PatientAppointmentsPage,
  PatientConsentsPage,
  PatientEmergencyQrPage,
  PatientMedicationsPage,
  PatientSettingsPage,
  PatientShell,
  SharedNotificationsPage,
} from './pages/patient/PatientPortalExtended';
import { PatientAiAssistantPage } from './pages/patient/PatientAiAssistantPage';
import {
  DoctorAccessRequestsPage,
  DoctorAppointmentsPage,
  DoctorAuthorizedRecordsPage,
  DoctorDashboardPage,
  DoctorNotificationsAndAuditPage,
  DoctorPatientSearchPage,
  DoctorPrescriptionsPage,
  DoctorProfilePage,
  DoctorShell,
} from './pages/doctor/DoctorPortal';
import {
  HospitalAccessRequestsPage,
  HospitalAppointmentsPage,
  HospitalDashboardPage,
  HospitalDepartmentsPage,
  HospitalDoctorsPage,
  HospitalProfilePage,
  HospitalReportsPage,
  HospitalShell,
  HospitalStaffPage,
} from './pages/hospital/HospitalPortal';
import {
  AdminAppointmentsPage,
  AdminAuditLogsPage,
  AdminDashboardPage,
  AdminSettingsPage,
  AdminShell,
  AdminUsersByRolePage,
  AdminVerificationPage,
} from './pages/admin/AdminPortal';

function RoleGuard({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/emergency" element={<EmergencyViewPage />} />
            <Route path="/emergency/:token" element={<EmergencyViewPage />} />

            {/* Patient Portal (15 Pages) */}
            <Route path="/patient" element={<Navigate to="/patient/dashboard" replace />} />
            <Route path="/patient/dashboard" element={<RoleGuard role="patient"><PatientShell><PatientDashboardPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/medi-id" element={<RoleGuard role="patient"><PatientShell><PatientMediIdPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/profile" element={<RoleGuard role="patient"><PatientShell><PatientProfilePage /></PatientShell></RoleGuard>} />
            <Route path="/patient/history" element={<RoleGuard role="patient"><PatientShell><PatientHistoryPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/ai-assistant" element={<RoleGuard role="patient"><PatientShell><PatientAiAssistantPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/prescriptions" element={<RoleGuard role="patient"><PatientShell><PatientPrescriptionsPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/reports" element={<RoleGuard role="patient"><PatientShell><PatientHistoryPage reportsOnly /></PatientShell></RoleGuard>} />
            <Route path="/patient/allergies" element={<RoleGuard role="patient"><PatientShell><PatientAllergiesPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/medications" element={<RoleGuard role="patient"><PatientShell><PatientMedicationsPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/appointments" element={<RoleGuard role="patient"><PatientShell><PatientAppointmentsPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/emergency-qr" element={<RoleGuard role="patient"><PatientShell><PatientEmergencyQrPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/consents" element={<RoleGuard role="patient"><PatientShell><PatientConsentsPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/access-history" element={<RoleGuard role="patient"><PatientShell><PatientAccessHistoryPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/notifications" element={<RoleGuard role="patient"><PatientShell><SharedNotificationsPage /></PatientShell></RoleGuard>} />
            <Route path="/patient/settings" element={<RoleGuard role="patient"><PatientShell><PatientSettingsPage /></PatientShell></RoleGuard>} />

            {/* Doctor Portal (8 Pages) */}
            <Route path="/doctor" element={<Navigate to="/doctor/dashboard" replace />} />
            <Route path="/doctor/dashboard" element={<RoleGuard role="doctor"><DoctorShell><DoctorDashboardPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/search" element={<RoleGuard role="doctor"><DoctorShell><DoctorPatientSearchPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/access-requests" element={<RoleGuard role="doctor"><DoctorShell><DoctorAccessRequestsPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/records" element={<RoleGuard role="doctor"><DoctorShell><DoctorAuthorizedRecordsPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/prescriptions" element={<RoleGuard role="doctor"><DoctorShell><DoctorPrescriptionsPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/appointments" element={<RoleGuard role="doctor"><DoctorShell><DoctorAppointmentsPage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/profile" element={<RoleGuard role="doctor"><DoctorShell><DoctorProfilePage /></DoctorShell></RoleGuard>} />
            <Route path="/doctor/notifications" element={<RoleGuard role="doctor"><DoctorShell><DoctorNotificationsAndAuditPage /></DoctorShell></RoleGuard>} />

            {/* Hospital Portal (8 Pages) */}
            <Route path="/hospital" element={<Navigate to="/hospital/dashboard" replace />} />
            <Route path="/hospital/dashboard" element={<RoleGuard role="hospital"><HospitalShell><HospitalDashboardPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/profile" element={<RoleGuard role="hospital"><HospitalShell><HospitalProfilePage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/doctors" element={<RoleGuard role="hospital"><HospitalShell><HospitalDoctorsPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/departments" element={<RoleGuard role="hospital"><HospitalShell><HospitalDepartmentsPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/staff" element={<RoleGuard role="hospital"><HospitalShell><HospitalStaffPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/appointments" element={<RoleGuard role="hospital"><HospitalShell><HospitalAppointmentsPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/access-requests" element={<RoleGuard role="hospital"><HospitalShell><HospitalAccessRequestsPage /></HospitalShell></RoleGuard>} />
            <Route path="/hospital/reports" element={<RoleGuard role="hospital"><HospitalShell><HospitalReportsPage /></HospitalShell></RoleGuard>} />

            {/* Admin Portal (8 Pages) */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<RoleGuard role="admin"><AdminShell><AdminDashboardPage /></AdminShell></RoleGuard>} />
            <Route path="/admin/patients" element={<RoleGuard role="admin"><AdminShell><AdminUsersByRolePage role="patient" title="Registered Patients" /></AdminShell></RoleGuard>} />
            <Route path="/admin/doctors" element={<RoleGuard role="admin"><AdminShell><AdminUsersByRolePage role="doctor" title="Registered Doctors" /></AdminShell></RoleGuard>} />
            <Route path="/admin/hospitals" element={<RoleGuard role="admin"><AdminShell><AdminUsersByRolePage role="hospital" title="Registered Hospitals" /></AdminShell></RoleGuard>} />
            <Route path="/admin/verification" element={<RoleGuard role="admin"><AdminShell><AdminVerificationPage /></AdminShell></RoleGuard>} />
            <Route path="/admin/appointments" element={<RoleGuard role="admin"><AdminShell><AdminAppointmentsPage /></AdminShell></RoleGuard>} />
            <Route path="/admin/audit-logs" element={<RoleGuard role="admin"><AdminShell><AdminAuditLogsPage /></AdminShell></RoleGuard>} />
            <Route path="/admin/settings" element={<RoleGuard role="admin"><AdminShell><AdminSettingsPage /></AdminShell></RoleGuard>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
