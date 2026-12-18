import { Routes, Route, Outlet } from 'react-router-dom';
import { useEffect, useState } from "react";

// Pages
import LandingPage from './pages/LandingPage';
import Register from './pages/auth/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminEmployeeDetails from './pages/admin/AdminEmployeeDetails';
import AdminReports from './pages/admin/AdminReports';
import AdminPayroll from './pages/admin/AdminPayroll';
import AdminHelpDesk from './pages/admin/AdminHelpDesk';
import AdminAppointmentLetter from './pages/admin/AdminAppointmentLetter';
import AppointmentLetterForm from './pages/admin/AppointmentLetterForm';
import AppointmentLetterPreview from './pages/admin/AppointmentLetterPreview';
import AdminHRChecklist from './pages/admin/AdminHRChecklist';
import HRChecklistForm from './pages/admin/HRChecklistForm';
import AppointmentPacketPreview from './pages/admin/AppointmentPacketPreview';
import GovtAppointmentGenerator from './pages/admin/GovtAppointmentGenerator';
import GovtAppointmentLetterPage2 from './pages/admin/GovtAppointmentLetterPage2';
import PersonalRecordGenerator from './pages/admin/PersonalRecordGenerator';
import EmployeeHandbookGenerator from './pages/admin/EmployeeHandbookGenerator';
import EmployeeHandbookPage2 from './pages/admin/EmployeeHandbookPage2';
import SalaryAnnexureGenerator from './pages/admin/SalaryAnnexureGenerator';
import FormDGenerator from './pages/admin/FormDGenerator';
import NominationForm2Generator from './pages/admin/NominationForm2Generator';
import Form11Generator from './pages/admin/Form11Generator';
import FormFGenerator from './pages/admin/FormFGenerator';
import Form1Generator from './pages/admin/Form1Generator';
import CompanyProfile from './pages/admin/CompanyProfile';
import AdminSettings from './pages/admin/AdminSettings';

// Super Admin Pages
import SuperAdminDashboard from './pages/super-admin/SuperAdminDashboard';
import CompanyManagement from './pages/super-admin/CompanyManagement';
import CompanyAdminManagement from './pages/super-admin/CompanyAdminManagement';
import SuperAdminReports from './pages/super-admin/SuperAdminReports';
import SupportDesk from './pages/super-admin/SupportDesk';
import Notifications from './pages/super-admin/Notifications';
import RolesPermissions from './pages/super-admin/RolesPermissions';
import SystemSettings from './pages/super-admin/SystemSettings';
import MyProfile from './pages/super-admin/MyProfile';

import { AppointmentWizardProvider } from './context/AppointmentWizardContext';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import SuperAdminLayout from './layouts/SuperAdminLayout';

// Django API Fetch Component
function HelloAPI() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/hello/")
      .then((res) => res.json())
      .then((data) => setMessage(data.message))
      .catch(() => {});
  }, []);

  return (
    <div>
      <h1>Message from Django:</h1>
      <p>{message}</p>
    </div>
  );
}

//Main App Component
function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/hello" element={<HelloAPI />} /> {/* API fetch test */}
      </Route>

      {/* Super Admin Routes */}
      <Route element={<SuperAdminLayout />}>
        <Route path="/super-admin/dashboard" element={<SuperAdminDashboard />} />
        <Route path="/super-admin/company-management" element={<CompanyManagement />} />
        <Route path="/super-admin/company-admin-management" element={<CompanyAdminManagement />} />
        <Route path="/super-admin/reports" element={<SuperAdminReports />} />
        <Route path="/super-admin/support-desk" element={<SupportDesk />} />
        <Route path="/super-admin/notifications" element={<Notifications />} />
        <Route path="/super-admin/roles-permissions" element={<RolesPermissions />} />
        <Route path="/super-admin/system-settings" element={<SystemSettings />} />
        <Route path="/super-admin/my-profile" element={<MyProfile />} />
      </Route>

      {/* Admin Protected Routes */}
      <Route element={<AdminLayout />}>
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/attendance" element={<AdminAttendance />} />
        <Route path="/admin/employees" element={<AdminEmployeeDetails />} />
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/payroll" element={<AdminPayroll />} />
        <Route path="/admin/helpdesk" element={<AdminHelpDesk />} />
        <Route path="/admin/company-profile" element={<CompanyProfile />} />
        <Route path="/admin/settings" element={<AdminSettings />} />

        <Route element={(
          <AppointmentWizardProvider>
            <Outlet />
          </AppointmentWizardProvider>
        )}>
          <Route path="/admin/appointment-letter" element={<AdminAppointmentLetter />} />
          <Route path="/admin/appointment-letter/form" element={<AppointmentLetterForm />} />
          <Route path="/admin/appointment-letter/hr-checklist" element={<HRChecklistForm wizard />} />
          <Route path="/admin/appointment-letter/final-preview" element={<AppointmentPacketPreview />} />
          <Route path="/admin/appointment-letter/preview" element={<AppointmentLetterPreview />} />
          <Route path="/admin/appointment-letter/govt-generator" element={<GovtAppointmentGenerator />} />
          <Route path="/admin/appointment-letter/govt-page-2" element={<GovtAppointmentLetterPage2 />} />
          <Route path="/admin/appointment-letter/personal-record" element={<PersonalRecordGenerator />} />
          <Route path="/admin/appointment-letter/handbook" element={<EmployeeHandbookGenerator />} />
          <Route path="/admin/appointment-letter/handbook-page-2" element={<EmployeeHandbookPage2 />} />
          <Route path="/admin/appointment-letter/salary-annexure" element={<SalaryAnnexureGenerator />} />
          <Route path="/admin/appointment-letter/form-d" element={<FormDGenerator />} />
          <Route path="/admin/appointment-letter/nomination-form-2" element={<NominationForm2Generator />} />
          <Route path="/admin/appointment-letter/form-11" element={<Form11Generator />} />
          <Route path="/admin/appointment-letter/form-f" element={<FormFGenerator />} />
          <Route path="/admin/appointment-letter/form-1" element={<Form1Generator />} />
          <Route path="/admin/hr-checklist/form" element={<HRChecklistForm />} />
        </Route>
        <Route path="/admin/hr-checklist" element={<AdminHRChecklist />} />
      </Route>
    </Routes>
  );
}

export default App;
