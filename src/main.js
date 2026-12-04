import { registerDynamicServiceWorker } from "./lib/supabase.js";
import { state, setRenderCallback } from "./state/store.js";
import { restoreSavedSession } from "./services/authService.js";
import { getNavItemsForProfile } from "./router/navigation.js";
import { renderLoginPage, bindLoginEvents } from "./pages/LoginPage.js";
import { renderStaffShell, bindStaffShellEvents } from "./layouts/StaffShell.js";
import { renderDashboardPage, bindDashboardEvents } from "./pages/DashboardPage.js";
import { renderClassesPage, renderClassModals, bindClassesEvents } from "./pages/ClassesPage.js";
import { renderSubjectsPage, renderSubjectModals, bindSubjectsEvents } from "./pages/SubjectsPage.js";
import { renderStudentsPage, renderStudentModals, bindStudentsEvents } from "./pages/StudentsPage.js";
import { renderTeachersPage, renderTeacherModals, bindTeachersEvents } from "./pages/TeachersPage.js";
import { renderAttendancePage, renderAttendanceModals, bindAttendanceEvents } from "./pages/AttendancePage.js";
import { renderAssessmentsPage, renderAssessmentModals, bindAssessmentsEvents } from "./pages/AssessmentsPage.js";
import { renderTeacherAdminPage, renderTeacherAdminModals, bindTeacherAdminEvents } from "./pages/TeacherAdminPage.js";
import { renderMonitoringPage, renderMonitoringModals, bindMonitoringEvents } from "./pages/MonitoringPage.js";
import { renderRekapPage, renderRekapModals, bindRekapEvents } from "./pages/RekapPage.js";
import { renderSchoolSettingsPage, bindSchoolSettingsEvents } from "./pages/SchoolSettingsPage.js";
import { renderPrintIdentityPage, bindPrintIdentityEvents } from "./pages/PrintIdentityPage.js";
import { renderStudentPortalPage, bindStudentPortalEvents } from "./pages/StudentPortalPage.js";
import { renderCommonModals, bindCommonModalEvents } from "./components/CommonModals.js";
import { renderDocumentPreviewModal, bindDocumentPreviewEvents } from "./components/DocumentPreviewModal.js";

function renderApp() {
  const root = document.getElementById("sapa-root");
  if (!root) return;

  if (!state.session) {
    root.innerHTML = renderLoginPage() + renderCommonModals();
    bindLoginEvents();
    bindCommonModalEvents();
  } else if (state.session.role === "student") {
    root.innerHTML = renderStudentPortalPage() + renderCommonModals();
    bindStudentPortalEvents();
    bindCommonModalEvents();
  } else {
    const prof = state.session.profile;
    const navItems = getNavItemsForProfile(prof);
    const activeObj = navItems.find((n) => n.id === state.activeMenu) || navItems[0];

    let mainContent = "";
    switch (activeObj.id) {
      case "classes":
        mainContent = renderClassesPage();
        break;
      case "subjects":
        mainContent = renderSubjectsPage();
        break;
      case "students":
        mainContent = renderStudentsPage();
        break;
      case "teachers":
        mainContent = renderTeachersPage();
        break;
      case "attendance":
        mainContent = renderAttendancePage();
        break;
      case "assessments":
        mainContent = renderAssessmentsPage();
        break;
      case "administrations":
        mainContent = renderTeacherAdminPage();
        break;
      case "monitoring":
        mainContent = renderMonitoringPage();
        break;
      case "rekap":
        mainContent = renderRekapPage();
        break;
      case "school_settings":
        mainContent = renderSchoolSettingsPage();
        break;
      case "print_identity":
        mainContent = renderPrintIdentityPage();
        break;
      default:
        mainContent = renderDashboardPage();
    }

    const allModalsHtml =
      renderCommonModals() +
      renderClassModals() +
      renderSubjectModals() +
      renderStudentModals() +
      renderTeacherModals() +
      renderAttendanceModals() +
      renderAssessmentModals() +
      renderTeacherAdminModals() +
      renderMonitoringModals() +
      renderRekapModals() +
      renderDocumentPreviewModal();

    root.innerHTML = renderStaffShell(mainContent) + allModalsHtml;
    bindStaffShellEvents();

    switch (activeObj.id) {
      case "dashboard":
        bindDashboardEvents();
        break;
      case "classes":
        bindClassesEvents();
        break;
      case "subjects":
        bindSubjectsEvents();
        break;
      case "students":
        bindStudentsEvents();
        break;
      case "teachers":
        bindTeachersEvents();
        break;
      case "attendance":
        bindAttendanceEvents();
        break;
      case "assessments":
        bindAssessmentsEvents();
        break;
      case "administrations":
        bindTeacherAdminEvents();
        break;
      case "monitoring":
        bindMonitoringEvents();
        break;
      case "rekap":
        bindRekapEvents();
        break;
      case "school_settings":
        bindSchoolSettingsEvents();
        break;
      case "print_identity":
        bindPrintIdentityEvents();
        break;
    }

    bindCommonModalEvents();
    bindDocumentPreviewEvents();
  }

  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

async function bootstrapApp() {
  registerDynamicServiceWorker();
  setRenderCallback(renderApp);
  const restored = await restoreSavedSession();
  if (!restored) {
    renderApp();
  }
}

bootstrapApp();
