import { state, triggerRender } from "../state/store.js";
import { isAdminUser } from "../utils/permissions.js";

/**
 * Susunan Menu Utama & Submenu SAPA (Urutan Final):
 * 1. Dashboard Utama
 * 2. Administrasi Guru
 * 3. Data Mata Pelajaran
 * 4. Data Kelas
 * 5. Data Akun Guru
 * 6. Data Murid & Kartu
 * 7. Absensi Murid
 * 8. Bank Soal & Ujian (4 Submenu)
 * 9. Monitoring Asesmen
 * 10. Rekap Nilai (6 Submenu)
 * 11. Pengaturan (Setting KKTP, Setting Identitas Cetak, Setting Identitas Sekolah)
 * 12. Tentang SAPA
 */
export function getNavItemsForProfile(profile) {
  const admin = isAdminUser(profile);
  return [
    { id: "dashboard", label: "Dashboard Utama", shortLabel: "Beranda", icon: "layout-dashboard", primaryMobile: true },
    { id: "administrations", label: "Administrasi Guru", shortLabel: "Adm. Guru", icon: "folder-kanban", primaryMobile: false },
    ...(admin ? [{ id: "subjects", label: "Data Mata Pelajaran", shortLabel: "Mapel", icon: "book-open", primaryMobile: false }] : []),
    ...(admin ? [{ id: "classes", label: "Data Kelas", shortLabel: "Kelas", icon: "school", primaryMobile: false }] : []),
    ...(admin ? [{ id: "teachers", label: "Data Akun Guru", shortLabel: "Guru", icon: "user-check", primaryMobile: false }] : []),
    { id: "students", label: "Data Murid & Kartu", shortLabel: "Murid", icon: "users", primaryMobile: false },
    { id: "attendance", label: "Absensi Murid", shortLabel: "Absensi", icon: "calendar-check", primaryMobile: true },
    {
      id: "assessments",
      label: "Bank Soal & Ujian",
      shortLabel: "Bank Soal",
      icon: "file-text",
      primaryMobile: true,
      children: [
        { id: "asm_slm", label: "Sumatif Lingkup Materi", jenis: "Sumatif Lingkup Materi" },
        { id: "asm_sts", label: "Sumatif Tengah Semester", jenis: "Sumatif Tengah Semester" },
        { id: "asm_sas", label: "Sumatif Akhir Semester", jenis: "Sumatif Akhir Semester" },
        { id: "asm_other", label: "Lainnya", jenis: "Lainnya" }
      ]
    },
    { id: "monitoring", label: "Monitoring Asesmen", shortLabel: "Monitor", icon: "monitor-check", primaryMobile: true },
    {
      id: "rekap",
      label: "Rekap Nilai",
      shortLabel: "Rekap",
      icon: "award",
      primaryMobile: false,
      children: [
        { id: "rekap_slm", label: "Rekap Nilai Sumatif Lingkup Materi" },
        { id: "rekap_sts", label: "Rekap Nilai Sumatif Tengah Semester" },
        { id: "rekap_sas_pkg", label: "Rekap Nilai Sumatif Akhir Semester" },
        { id: "rekap_other", label: "Rekap Lainnya" },
        { id: "rekap_sas", label: "Laporan Hasil Sumatif Akhir Semester" },
        { id: "rekap_report", label: "Laporan Hasil Belajar Murid" }
      ]
    },
    {
      id: "settings_group",
      label: "Pengaturan",
      shortLabel: "Pengaturan",
      icon: "settings",
      primaryMobile: false,
      children: [
        { id: "kktp_settings", label: "Setting KKTP" },
        { id: "print_identity", label: "Setting Identitas Cetak" },
        ...(admin ? [{ id: "school_settings", label: "Setting Identitas Sekolah" }] : [])
      ]
    },
    { id: "about", label: "Tentang SAPA", shortLabel: "Tentang", icon: "info", primaryMobile: false }
  ];
}

export function resolveActiveNavInfo(navItems, activeId) {
  for (const item of navItems) {
    if (item.id === activeId) {
      return { parent: item, child: item.children ? item.children[0] : null };
    }
    if (Array.isArray(item.children)) {
      const child = item.children.find((c) => c.id === activeId);
      if (child) return { parent: item, child };
    }
  }
  return { parent: navItems[0], child: null };
}

export function navigateTo(menuId) {
  if (menuId === "assessments") {
    state.activeMenu = "asm_slm";
    state.filters.assessmentViewMode = "list";
    state.expandedSidebarGroups.assessments = true;
  } else if (menuId === "rekap") {
    state.activeMenu = "rekap_slm";
    state.expandedSidebarGroups.rekap = true;
  } else if (menuId === "settings_group") {
    state.activeMenu = "kktp_settings";
    state.expandedSidebarGroups.settings_group = true;
  } else {
    state.activeMenu = menuId;
    if (menuId.startsWith("asm_")) {
      state.filters.assessmentViewMode = "list";
      state.expandedSidebarGroups.assessments = true;
    }
    if (menuId.startsWith("rekap_")) {
      state.expandedSidebarGroups.rekap = true;
    }
    if (["kktp_settings", "print_identity", "school_settings"].includes(menuId)) {
      state.expandedSidebarGroups.settings_group = true;
    }
  }
  state.mobileSidebarOpen = false;
  state.mobileMoreOpen = false;
  triggerRender();
}
