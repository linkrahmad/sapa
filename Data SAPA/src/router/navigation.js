import { state, triggerRender } from "../state/store.js";
import { isAdminUser } from "../utils/permissions.js";

/**
 * Daftar menu navigasi staff sesuai role (Administrator vs Guru).
 * Mempertahankan nama menu dari referensi index.html + Administrasi Guru & Setting Identitas Sekolah.
 */
export function getNavItemsForProfile(profile) {
  const admin = isAdminUser(profile);
  return [
    { id: "dashboard", label: "Dashboard Utama", shortLabel: "Beranda", icon: "layout-dashboard", primaryMobile: true },
    ...(admin ? [{ id: "classes", label: "Data Kelas", shortLabel: "Kelas", icon: "school", primaryMobile: false }] : []),
    ...(admin ? [{ id: "subjects", label: "Data Mata Pelajaran", shortLabel: "Mapel", icon: "book-open", primaryMobile: false }] : []),
    { id: "students", label: "Data Murid & Kartu", shortLabel: "Murid", icon: "users", primaryMobile: false },
    ...(admin ? [{ id: "teachers", label: "Data Akun Guru", shortLabel: "Guru", icon: "user-check", primaryMobile: false }] : []),
    { id: "attendance", label: "Absensi Murid", shortLabel: "Absensi", icon: "calendar-check", primaryMobile: true },
    { id: "assessments", label: "Bank Soal & Ujian", shortLabel: "Bank Soal", icon: "file-text", primaryMobile: true },
    { id: "administrations", label: "Administrasi Guru", shortLabel: "Adm. Guru", icon: "folder-kanban", primaryMobile: false },
    { id: "monitoring", label: "Monitoring Asesmen", shortLabel: "Monitor", icon: "monitor-check", primaryMobile: true },
    { id: "rekap", label: "Rekap Nilai & KKTP", shortLabel: "Rekap", icon: "award", primaryMobile: false },
    ...(admin ? [{ id: "school_settings", label: "Setting Identitas Sekolah", shortLabel: "Sekolah", icon: "building-2", primaryMobile: false }] : []),
    { id: "print_identity", label: "Setting Identitas Cetak", shortLabel: "Cetak", icon: "printer", primaryMobile: false }
  ];
}

export function navigateTo(menuId) {
  state.activeMenu = menuId;
  state.mobileSidebarOpen = false;
  state.mobileMoreOpen = false;
  triggerRender();
}
