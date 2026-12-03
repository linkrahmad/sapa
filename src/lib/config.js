// Konfigurasi Supabase, Identitas Sekolah Default, dan Konstanta SAPA
export const IS_PREVIEW = false;

export const SUPABASE_URL = "https://zjgvnxslmiicvcclwsif.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_Gxkvlu2McfKJc8EDTqGLng_HEKwtCgk";

export const DEFAULT_SCHOOL_IDENTITY = {
  govLine1: "PEMERINTAH KOTA BANDA ACEH",
  govLine2: "DINAS PENDIDIKAN DAN KEBUDAYAAN",
  schoolName: "SD NEGERI 40 BANDA ACEH",
  schoolAddress: "Jl. Nyak Adam Kamil I, Neusu Jaya, Kec. Baiturrahman, Kota Banda Aceh",
  schoolCity: "Banda Aceh",
  maxImageSizeMB: 2,
  namaKepsek: "",
  nipKepsek: ""
};

export const COPYRIGHT_TEXT = "© 2026 SAPA — SD Negeri 40 Banda Aceh";

export const MAX_EXAM_VIOLATIONS = 5;
export const SESSION_TIMEOUT_SECONDS = 120;
export const FORCE_LOGOUT_PREFIX = "__FORCE_LOGOUT__";
export const DEFAULT_MAX_IMAGE_SIZE_MB = 2;
export const QUESTION_IMAGES_BUCKET = "question-images";

export const JENIS_GURU_OPTIONS = [
  "GURU KELAS",
  "GURU PAI",
  "GURU PJOK",
  "GURU BAHASA INGGRIS",
  "GURU BAHASA ACEH",
  "GURU MAPEL LAINNYA"
];

export const JENIS_SUMATIF_OPTIONS = [
  "Sumatif Akhir Bab",
  "Sumatif Tengah Semester",
  "Sumatif Akhir Semester"
];

export const SUBJECT_OPTIONS = [
  "PENDIDIKAN AGAMA ISLAM",
  "PENDIDIKAN PANCASILA",
  "BAHASA INDONESIA",
  "MATEMATIKA",
  "IPAS",
  "SENI RUPA",
  "SENI MUSIK",
  "PJOK",
  "BAHASA INGGRIS",
  "BAHASA ACEH",
  "KODING DAN KECERDASAN ARTIFISIAL",
  "LAINNYA (ISI MANUAL)"
];

export const QUESTION_TYPES = [
  { code: "PG", label: "Pilihan Ganda" },
  { code: "PGK", label: "Pilihan Ganda Kompleks" },
  { code: "BS", label: "Benar / Salah" },
  { code: "ISIAN", label: "Isian Singkat" },
  { code: "JODOH", label: "Menjodohkan" }
];

export const ADMIN_DOC_TYPES = [
  "CP / Capaian Pembelajaran",
  "TP / Tujuan Pembelajaran",
  "ATP / Silabus",
  "Modul Ajar / RPP",
  "Prota",
  "Promes",
  "Jurnal Mengajar Harian",
  "Kisi-Kisi & Analisis Soal",
  "Jadwal Pelajaran",
  "Kalender Pendidikan",
  "Dokumen Lainnya"
];

export const ADMIN_DOC_STATUSES = ["Draft", "Lengkap", "Revisi"];
