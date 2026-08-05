import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import CredentialGate from '@/components/zeypoint/CredentialGate';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Home from './pages/Home';
import ForCaregivers from './pages/ForCaregivers';
import ForFacilities from './pages/ForFacilities';
import CaregiverLayout from './pages/caregiver/CaregiverLayout';
import CaregiverHome from './pages/caregiver/CaregiverHome';
import FindShifts from './pages/caregiver/FindShifts';
import ShiftMap from './pages/caregiver/ShiftMap';
import ShiftDetail from './pages/caregiver/ShiftDetail';
import MyShifts from './pages/caregiver/MyShifts';
import Messages from './pages/caregiver/Messages';
import Profile from './pages/caregiver/Profile';
import PersonalInfo from './pages/caregiver/PersonalInfo';
import Documents from './pages/caregiver/Documents';
import Payments from './pages/caregiver/Payments';
import Conversation from './pages/caregiver/Conversation';
import Notifications from './pages/caregiver/Notifications';
import PrivacySecurity from './pages/caregiver/PrivacySecurity';
import HelpSupport from './pages/caregiver/HelpSupport';
import Performance from './pages/caregiver/Performance';
import ReferAFriend from './pages/caregiver/ReferAFriend';
import TimeTracking from './pages/caregiver/TimeTracking';
import LiveChat from './pages/caregiver/LiveChat';
import PayoutDashboard from './pages/caregiver/PayoutDashboard';
import FacilityLayout from './pages/facility/FacilityLayout';
import PostShift from './pages/facility/PostShift';
import FacilitySetup from './pages/facility/FacilitySetup';
import FacilitySettings from './pages/facility/FacilitySettings';
import OperationsDashboard from './pages/facility/OperationsDashboard';
import CoverageBoard from './pages/facility/CoverageBoard';
import StaffingCalendar from './pages/facility/StaffingCalendar';
import AlertsTasks from './pages/facility/AlertsTasks';
import OpenShifts from './pages/facility/OpenShifts';
import Applicants from './pages/facility/Applicants';
import AssignedCaregivers from './pages/facility/AssignedCaregivers';
import ActiveShifts from './pages/facility/ActiveShifts';
import RapidReplacement from './pages/facility/RapidReplacement';
import ShiftHistory from './pages/facility/ShiftHistory';
import CaregiverDirectory from './pages/facility/CaregiverDirectory';
import FavoriteCaregivers from './pages/facility/FavoriteCaregivers';
import InternalFloatPool from './pages/facility/InternalFloatPool';
import CredentialsCompliance from './pages/facility/CredentialsCompliance';
import FacilityOrientation from './pages/facility/FacilityOrientation';
import LiveAttendance from './pages/facility/LiveAttendance';
import TimesheetApproval from './pages/facility/TimesheetApproval';
import InvoicesPayments from './pages/facility/InvoicesPayments';
import StaffingCosts from './pages/facility/StaffingCosts';
import FacilityMessages from './pages/facility/FacilityMessages';
import IncidentsDisputes from './pages/facility/IncidentsDisputes';
import FacilitySupport from './pages/facility/FacilitySupport';
import ReportsAnalytics from './pages/facility/ReportsAnalytics';
import FacilityLocations from './pages/facility/FacilityLocations';
import UnitsDepartments from './pages/facility/UnitsDepartments';
import FacilityTeam from './pages/facility/FacilityTeam';
import BillingSetup from './pages/facility/BillingSetup';
import CareContinuityCircles from './pages/facility/CareContinuityCircles';
import FacilityCredits from './pages/facility/FacilityCredits';
import ReferFacility from './pages/facility/ReferFacility';
import RewardsCenter from './pages/caregiver/RewardsCenter';
import ReferCaregiver from './pages/caregiver/ReferCaregiver';
import PreferenceCenter from './pages/caregiver/PreferenceCenter';
import Rewards from './pages/Rewards';
import FoundingCommunity from './pages/FoundingCommunity';
import AdminGrowthCenter from './pages/admin/AdminGrowthCenter';
import AgencyOutreach from './pages/admin/AgencyOutreach';
import FacilityRelationships from './pages/caregiver/FacilityRelationships';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminSummaryDashboard from './pages/admin/AdminSummaryDashboard';
import CaregiverOnboarding from './pages/admin/CaregiverOnboarding';
import CaregiverDocumentProgress from './pages/admin/CaregiverDocumentProgress';
import AdminFacilityDashboard from './pages/admin/AdminFacilityDashboard';
import AdminCompliance from './pages/admin/AdminCompliance';
import DisputeResolution from './pages/admin/DisputeResolution';
import FacilityCompliance from './pages/admin/FacilityCompliance';
import CredentialVerification from './pages/admin/CredentialVerification';
import CredentialCenter from './pages/caregiver/CredentialCenter';
import PayoutHistory from './pages/caregiver/PayoutHistory';
import ShiftCalendar from './pages/caregiver/ShiftCalendar';
import ShiftCalendarMonthly from './pages/caregiver/ShiftCalendarMonthly';
import AdminCaregivers from './pages/admin/AdminCaregivers';
import AdminShifts from './pages/admin/AdminShifts';
import AdminPayments from './pages/admin/AdminPayments';
import PayoutManagement from './pages/admin/PayoutManagement';
import AdminSupport from './pages/admin/AdminSupport';
import AdminDocuments from './pages/admin/AdminDocuments';
import AdminMessages from './pages/admin/AdminMessages';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminAdmins from './pages/admin/AdminAdmins';
import AdminReviews from './pages/admin/AdminReviews';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';
import AdminLogin from './pages/admin/AdminLogin';
import Onboarding from './pages/Onboarding';
import VerifyEmail from './pages/VerifyEmail';
import BrowseShifts from './pages/BrowseShifts';
import FindCare from './pages/FindCare';
import MobilePublicGate from '@/components/zeypoint/MobilePublicGate';
import MatchDashboard from './pages/caregiver/MatchDashboard';
import ShiftCandidates from './pages/facility/ShiftCandidates';
import AIControlCenter from './pages/admin/AIControlCenter';
import FraudDetection from './pages/admin/FraudDetection';
import AICommandCenter from './pages/admin/AICommandCenter';
import TestingDashboard from './pages/admin/testing/TestingDashboard';
import TestPlans from './pages/admin/testing/TestPlans';
import TestCases from './pages/admin/testing/TestCases';
import TestExecution from './pages/admin/testing/TestExecution';
import Defects from './pages/admin/testing/Defects';
import Retesting from './pages/admin/testing/Retesting';
import ReleaseReadiness from './pages/admin/testing/ReleaseReadiness';
import TestReports from './pages/admin/testing/TestReports';
import TestingSettings from './pages/admin/testing/TestingSettings';
// Add page imports here

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // If already on an auth page, render it instead of redirecting (prevents loops)
      const path = window.location.pathname;
      const isAuthRoute = ['/login', '/admin/login', '/register', '/forgot-password', '/reset-password'].includes(path);
      if (!isAuthRoute) {
        navigateToLogin();
        return null;
      }
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<MobilePublicGate />}>
        <Route path="/" element={<Home />} />
        <Route path="/for-caregivers" element={<ForCaregivers />} />
        <Route path="/for-facilities" element={<ForFacilities />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/founding-community" element={<FoundingCommunity />} />
      </Route>
      <Route path="/find-care" element={<FindCare />} />
      <Route path="/browse-shifts" element={<CredentialGate><BrowseShifts /></CredentialGate>} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<CaregiverLayout />}>
          <Route path="/app" element={<CaregiverHome />} />
          <Route path="/app/matches" element={<CredentialGate><MatchDashboard /></CredentialGate>} />
          <Route path="/app/shifts" element={<CredentialGate><FindShifts /></CredentialGate>} />
          <Route path="/app/shift-map" element={<CredentialGate><ShiftMap /></CredentialGate>} />
          <Route path="/app/shifts/:id" element={<CredentialGate><ShiftDetail /></CredentialGate>} />
          <Route path="/app/my-shifts" element={<MyShifts />} />
          <Route path="/app/messages" element={<Messages />} />
          <Route path="/app/messages/:id" element={<Conversation />} />
          <Route path="/app/profile" element={<Profile />} />
          <Route path="/app/profile/personal-info" element={<PersonalInfo />} />
          <Route path="/app/profile/documents" element={<Documents />} />
          <Route path="/app/profile/payments" element={<Payments />} />
          <Route path="/app/notifications" element={<Notifications />} />
          <Route path="/app/profile/privacy" element={<PrivacySecurity />} />
          <Route path="/app/profile/help" element={<HelpSupport />} />
          <Route path="/app/performance" element={<Performance />} />
          <Route path="/app/refer" element={<ReferAFriend />} />
          <Route path="/app/time-tracking" element={<TimeTracking />} />
          <Route path="/app/payouts" element={<PayoutDashboard />} />
          <Route path="/app/live-chat" element={<LiveChat />} />
          <Route path="/caregiver/credentials" element={<CredentialCenter />} />
          <Route path="/caregiver/earnings" element={<PayoutHistory />} />
          <Route path="/caregiver/calendar" element={<ShiftCalendar />} />
          <Route path="/caregiver/shift-calendar" element={<ShiftCalendarMonthly />} />
          <Route path="/app/relationships" element={<FacilityRelationships />} />
          <Route path="/app/rewards" element={<RewardsCenter />} />
          <Route path="/app/refer-caregiver" element={<ReferCaregiver />} />
          <Route path="/app/preferences" element={<PreferenceCenter />} />
        </Route>
        <Route element={<FacilityLayout />}>
          <Route path="/facility/setup" element={<FacilitySetup />} />
          <Route path="/facility" element={<OperationsDashboard />} />
          <Route path="/facility/coverage" element={<CoverageBoard />} />
          <Route path="/facility/calendar" element={<StaffingCalendar />} />
          <Route path="/facility/alerts" element={<AlertsTasks />} />
          <Route path="/facility/post" element={<PostShift />} />
          <Route path="/facility/shifts" element={<OpenShifts />} />
          <Route path="/facility/match/:id" element={<ShiftCandidates />} />
          <Route path="/facility/applications" element={<Applicants />} />
          <Route path="/facility/assignments" element={<AssignedCaregivers />} />
          <Route path="/facility/active" element={<ActiveShifts />} />
          <Route path="/facility/replacement" element={<RapidReplacement />} />
          <Route path="/facility/history" element={<ShiftHistory />} />
          <Route path="/facility/directory" element={<CaregiverDirectory />} />
          <Route path="/facility/favorites" element={<FavoriteCaregivers />} />
          <Route path="/facility/float-pool" element={<InternalFloatPool />} />
          <Route path="/facility/credentials" element={<CredentialsCompliance />} />
          <Route path="/facility/orientation" element={<FacilityOrientation />} />
          <Route path="/facility/attendance" element={<LiveAttendance />} />
          <Route path="/facility/timesheets" element={<TimesheetApproval />} />
          <Route path="/facility/invoices" element={<InvoicesPayments />} />
          <Route path="/facility/costs" element={<StaffingCosts />} />
          <Route path="/facility/messages" element={<FacilityMessages />} />
          <Route path="/facility/incidents" element={<IncidentsDisputes />} />
          <Route path="/facility/support" element={<FacilitySupport />} />
          <Route path="/facility/reports" element={<ReportsAnalytics />} />
          <Route path="/facility/locations" element={<FacilityLocations />} />
          <Route path="/facility/units" element={<UnitsDepartments />} />
          <Route path="/facility/team" element={<FacilityTeam />} />
          <Route path="/facility/billing-setup" element={<BillingSetup />} />
          <Route path="/facility/settings" element={<FacilitySettings />} />
          <Route path="/facility/continuity" element={<CareContinuityCircles />} />
          <Route path="/facility/credits" element={<FacilityCredits />} />
          <Route path="/facility/refer" element={<ReferFacility />} />
        </Route>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/summary" element={<AdminSummaryDashboard />} />
          <Route path="/admin/onboarding" element={<CaregiverOnboarding />} />
          <Route path="/admin/document-progress" element={<CaregiverDocumentProgress />} />
          <Route path="/admin/facilities" element={<AdminDashboard />} />
          <Route path="/admin/facilities/:id" element={<AdminFacilityDashboard />} />
          <Route path="/admin/compliance" element={<FacilityCompliance />} />
          <Route path="/admin/verifications" element={<CredentialVerification />} />
          <Route path="/admin-compliance" element={<AdminCompliance />} />
          <Route path="/admin-disputes" element={<DisputeResolution />} />
          <Route path="/admin/caregivers" element={<AdminCaregivers />} />
          <Route path="/admin/shifts" element={<AdminShifts />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/payouts" element={<PayoutManagement />} />
          <Route path="/admin/match-engine" element={<AIControlCenter />} />
          <Route path="/admin/fraud" element={<FraudDetection />} />
          <Route path="/admin/ai-assistant" element={<AICommandCenter />} />
          <Route path="/admin/testing" element={<TestingDashboard />} />
          <Route path="/admin/testing/plans" element={<TestPlans />} />
          <Route path="/admin/testing/cases" element={<TestCases />} />
          <Route path="/admin/testing/execution" element={<TestExecution />} />
          <Route path="/admin/testing/defects" element={<Defects />} />
          <Route path="/admin/testing/retesting" element={<Retesting />} />
          <Route path="/admin/testing/release" element={<ReleaseReadiness />} />
          <Route path="/admin/testing/reports" element={<TestReports />} />
          <Route path="/admin/testing/settings" element={<TestingSettings />} />
          <Route path="/admin/messages" element={<AdminMessages />} />
          <Route path="/admin/documents" element={<AdminDocuments />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/support" element={<AdminSupport />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/growth" element={<AdminGrowthCenter />} />
          <Route path="/admin/agency-outreach" element={<AgencyOutreach />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/admins" element={<AdminAdmins />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App