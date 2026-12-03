import { DEFAULT_SCHOOL_IDENTITY, MAX_EXAM_VIOLATIONS } from "../lib/config.js";

let savedSchool = { ...DEFAULT_SCHOOL_IDENTITY };
try {
  const rawP = localStorage.getItem("sapa_principal_settings_v1");
  if (rawP) savedSchool = { ...savedSchool, ...JSON.parse(rawP) };
} catch (_) {}

export const state = {
  loginTab: "staff",
  showStaffPassword: false,
  loading: false,
  syncing: false,
  activeMenu: "dashboard",
  mobileSidebarOpen: false,
  mobileMoreOpen: false,
  sidebarCollapsed: localStorage.getItem("sapa_sidebar_collapsed_v1") === "true",
  savingPrintIdentity: false,
  savingAttendance: false,
  savingSchoolSettings: false,

  session: null,
  _activeExam: null,
  _isAuthorizedExamExit: false,
  _violationModal: { open: false, reason: "", timestamp: "", count: 0, max: MAX_EXAM_VIOLATIONS },
  _portalFullscreenAlert: { open: false, reason: "" },
  _preExamPrayerModal: { open: false, assessmentId: "", title: "", mapel: "", durasi: 60, isResume: false },
  _postExamThanksModal: { open: false, title: "", mapel: "", isAutoTimeout: false },
  _submitConfirmOpen: false,
  _authAlertModal: { open: false, title: "", message: "" },

  data: {
    classes: [],
    subjects: [],
    students: [],
    profiles: [],
    assessments: [],
    questions: [],
    exam_sessions: [],
    attendance: [],
    teacher_administrations: []
  },

  filters: {
    studentClass: "ALL",
    studentSearch: "",
    attendanceTab: "input",
    attendanceClass: "",
    attendanceDate: "",
    attHistClass: "",
    attHistStudentId: "ALL",
    attHistStartDate: "",
    attHistEndDate: "",
    attRekapClass: "",
    attRekapStartDate: "",
    attRekapEndDate: "",

    assessmentViewMode: "list",
    selectedAssessmentId: "",
    asmSearch: "",
    asmMapel: "ALL",
    asmKelas: "ALL",
    asmStatus: "ALL",
    asmSort: "newest",

    monClass: "ALL",
    monJudul: "ALL",
    monOnlineStatus: "ALL",
    monControlAction: "ALL",
    monSearch: "",

    rekapClass: "",
    rekapAssessmentId: "",

    adminDocSearch: "",
    adminDocType: "ALL",
    adminDocStatus: "ALL",
    adminDocClass: "ALL"
  },

  settings: {
    school: savedSchool,
    printIdentity: null,
    maxImageSizeMB: Number(savedSchool.maxImageSizeMB || 2)
  },

  previewModal: {
    open: false,
    type: "",
    params: {},
    paperSize: "a4",
    orientation: "portrait",
    questionPrintMode: "soal_only",
    rekapPrintMode: "leger",
    selectedStudentId: "ALL"
  },

  modals: {
    logoutConfirmModal: { open: false },
    presentAllConfirmModal: { open: false, kelas: "", tanggal: "", totalStudents: 0, existingCount: 0, changedCount: 0 },
    resetDeviceModal: { open: false, studentObj: null },
    resetExamModal: { open: false, studentObj: null, sessionId: "", assessmentId: "" },
    editAttendanceModal: { open: false, recordId: null, studentId: "", studentName: "", kelas: "", tanggal: "", oldStatus: "", newStatus: "H", keterangan: "", auditHistory: [] },
    principalModal: { open: false, namaKepsek: "", nipKepsek: "" },
    classModal: { open: false, editId: null, namaKelas: "" },
    deleteClassModal: { open: false, classObj: null },
    subjectModal: { open: false, editId: null, namaMapel: "", kodeMapel: "" },
    deleteSubjectModal: { open: false, subjectObj: null, relatedAssessmentCount: 0 },
    studentModal: { open: false, editId: null, nama: "", jk: "L", kelas: "", token: "", fotoUrl: "" },
    bulkStudentModal: { open: false, kelas: "", rawText: "" },
    deleteStudentModal: { open: false, studentObj: null },
    teacherModal: { open: false, editId: null, nama: "", email: "", nip: "", password: "", status: "Aktif", jenisGuru: "GURU KELAS", customJenisGuru: "", kelasAmpuhan: [], mapelAmpuhan: [] },
    deleteTeacherModal: { open: false, teacherObj: null },
    assessmentModal: { open: false, editId: null, mapel: "MATEMATIKA", customMapel: "", jenisSumatif: "Sumatif Akhir Bab", judul: "", selectedClasses: [], allClassesSelected: true, semester: "1 (Ganjil)", tahunPelajaran: "2026/2027", durasi: 60, kktp: 75, isActive: true },
    deleteAssessmentModal: { open: false, assessmentObj: null, questionCount: 0 },
    questionModal: {
      open: false,
      editId: null,
      tipe: "PG",
      stimulusBacaan: "",
      stimulusImgUrl: "",
      selectedStimulusId: "",
      pertanyaan: "",
      opsiA: "",
      opsiB: "",
      opsiC: "",
      opsiD: "",
      opsiImgA: "",
      opsiImgB: "",
      opsiImgC: "",
      opsiImgD: "",
      uploadingOptionKey: "",
      kunci: "A",
      pgkScoringMode: "proporsional",
      bsItems: [{ pernyataan: "", kunci: "B" }],
      jodohItems: [{ kiri: "", kanan: "" }],
      poin: 2,
      gambarUrl: "",
      uploadedImageUrl: "",
      uploadedFileName: "",
      uploadedFileSizeKB: 0,
      isUploadingImage: false,
      imageError: "",
      isBacaan: false,
      stimulusGroup: ""
    },
    adminDocModal: {
      open: false,
      editId: null,
      judul: "",
      jenisDokumen: "Modul Ajar / RPP",
      customJenis: "",
      mapel: "",
      kelas: "",
      semester: "1 (Ganjil)",
      tahunPelajaran: "2026/2027",
      status: "Draft",
      catatan: "",
      fileUrl: "",
      fileName: "",
      isUploading: false
    },
    deleteAdminDocModal: { open: false, docObj: null }
  }
};

let _renderCallback = null;

export function setRenderCallback(cb) {
  _renderCallback = cb;
}

export function triggerRender() {
  if (typeof _renderCallback === "function") {
    _renderCallback();
  }
}
