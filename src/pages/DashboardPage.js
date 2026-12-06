import { state, triggerRender } from "../state/store.js";
import { escapeHtml, formatIndonesianFullDate, getTodayIso } from "../utils/formatters.js";
import { isAdminUser, getAllowedClasses, getAllowedSubjects, getAllowedAssessmentsForStaff } from "../utils/permissions.js";
import { navigateTo } from "../router/navigation.js";

export function renderDashboardPage() {
  const prof = state.session?.profile || {};
  const admin = isAdminUser(prof);
  const roleDisplay = admin ? "Administrator Sekolah" : String(prof.jenis_guru || "Guru").trim();
  const schoolName = state.settings.school?.schoolName || "SD NEGERI 40 BANDA ACEH";

  const allowedClasses = getAllowedClasses();
  const allowedSubjects = getAllowedSubjects().filter((s) => s !== "LAINNYA (ISI MANUAL)");
  const studentsCount = state.data.students.filter((s) => allowedClasses.includes(s.kelas)).length;

  const todayIso = getTodayIso();
  const allowedStudentIds = new Set(
    state.data.students.filter((s) => allowedClasses.includes(s.kelas)).map((s) => String(s.id))
  );
  const todayPresentCount = state.data.attendance.filter(
    (a) =>
      String(a.tanggal || "").slice(0, 10) === todayIso &&
      String(a.status || "").toUpperCase() === "H" &&
      (allowedStudentIds.has(String(a.student_id)) || allowedClasses.includes(a.kelas))
  ).length;

  const allowedAsms = getAllowedAssessmentsForStaff();
  const activeAsms = allowedAsms.filter((a) => a.is_active);
  const allowedAsmIds = new Set(allowedAsms.map((a) => String(a.id)));
  const completedSessions = state.data.exam_sessions.filter(
    (s) => s.status === "selesai" && allowedAsmIds.has(String(s.assessment_id))
  ).length;

  const activeYearLabel = allowedAsms[0]?.tahun_pelajaran || "2026/2027";
  const todayFormatted = formatIndonesianFullDate(new Date());

  return `
    <div class="space-y-6">
      <!-- EXECUTIVE HEADER BANNER (WARM & MODERN GRADIENT + AURORA ANIMATION) -->
      <section class="relative overflow-hidden rounded-3xl sapa-banner-aurora text-white p-6 sm:p-7 shadow-soft border border-blue-700/40">
        <div class="sapa-aurora-orb sapa-aurora-orb-1 pointer-events-none"></div>
        <div class="sapa-aurora-orb sapa-aurora-orb-2 pointer-events-none"></div>

        <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div class="space-y-2.5 min-w-0">
            <div class="flex flex-wrap items-center gap-2 sapa-stagger-1">
              <span class="sapa-badge-nowrap px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-[11px] font-bold tracking-wide uppercase backdrop-blur-xs">
                ${escapeHtml(schoolName)}
              </span>
              <span class="sapa-badge-nowrap px-3 py-1 rounded-full bg-blue-500/25 border border-blue-300/30 text-blue-100 text-[11px] font-semibold backdrop-blur-xs">
                Tahun Pelajaran ${escapeHtml(activeYearLabel)}
              </span>
              <span class="sapa-badge-nowrap px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-semibold backdrop-blur-xs">
                ${escapeHtml(todayFormatted)}
              </span>
            </div>

            <div class="space-y-1 pt-0.5">
              <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight text-white sapa-stagger-2">
                Selamat Datang, ${escapeHtml(prof.nama_lengkap || "Pengguna")}
              </h2>
              <p class="text-xs sm:text-sm text-blue-100/90 leading-relaxed max-w-2xl sapa-stagger-3">
                Anda masuk sebagai <strong class="text-white font-semibold">${escapeHtml(roleDisplay)}</strong>. Pantau ringkasan rombongan belajar, mata pelajaran, kehadiran murid, pelaksanaan asesmen, dan ketuntasan nilai secara real-time.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2.5 shrink-0 sapa-stagger-2">
            <div class="sapa-status-shimmer relative overflow-hidden px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xs shadow-xs">
              <div class="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">Status Sistem</div>
              <div class="flex items-center gap-2 text-xs sm:text-sm font-bold text-white mt-0.5">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
                </span>
                <span>Terhubung Ke Server SAPA</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- KARTU STATISTIK UTAMA (DATA AKTUAL, TINGGI & PERATAAN SERAGAM) -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch">
        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-[#0B192C]/30 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Kelas Kewenangan</div>
            <div class="text-2xl font-extrabold text-[#0B192C] sapa-tabular leading-none">${allowedClasses.length}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">Rombel aktif</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-[#0B192C] text-white flex items-center justify-center shrink-0">
            <i data-lucide="school" class="w-4 h-4"></i>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-sky-300 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Mata Pelajaran</div>
            <div class="text-2xl font-extrabold text-sky-700 sapa-tabular leading-none">${allowedSubjects.length}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">Mapel diampu</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
            <i data-lucide="book-open" class="w-4 h-4"></i>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-blue-300 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Total Murid</div>
            <div class="text-2xl font-extrabold text-[#2563EB] sapa-tabular leading-none">${studentsCount}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">Peserta didik</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-blue-50 text-[#2563EB] border border-blue-200/70 flex items-center justify-center shrink-0">
            <i data-lucide="users" class="w-4 h-4"></i>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-teal-300 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Hadir Hari Ini</div>
            <div class="text-2xl font-extrabold text-teal-700 sapa-tabular leading-none">${todayPresentCount}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">Murid hadir</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200/70 flex items-center justify-center shrink-0">
            <i data-lucide="calendar-check" class="w-4 h-4"></i>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-emerald-300 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Paket Asesmen</div>
            <div class="text-2xl font-extrabold text-emerald-700 sapa-tabular leading-none">${allowedAsms.length}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">${activeAsms.length} aktif</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
            <i data-lucide="file-check-2" class="w-4 h-4"></i>
          </div>
        </div>

        <div class="bg-white rounded-2xl p-4 border border-slate-200/90 hover:border-indigo-300 shadow-xs sapa-card-3d flex items-center justify-between gap-3 h-full">
          <div class="flex flex-col justify-between min-w-0 h-full space-y-1.5">
            <div class="text-xs font-semibold text-slate-500 leading-snug whitespace-nowrap">Ujian Selesai</div>
            <div class="text-2xl font-extrabold text-indigo-700 sapa-tabular leading-none">${completedSessions}</div>
            <div class="text-[11px] text-slate-400 font-medium leading-tight">Sesi tersimpan</div>
          </div>
          <div class="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200/70 flex items-center justify-center shrink-0">
            <i data-lucide="award" class="w-4 h-4"></i>
          </div>
        </div>
      </section>

      <!-- AKSES CEPAT ADMINISTRASI & EVALUASI -->
      <section class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-[#0B192C]">Akses Cepat Administrasi &amp; Evaluasi</h2>
            <p class="text-xs text-slate-500 mt-0.5">Navigasi langsung ke modul operasional utama pembelajaran dan asesmen.</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button type="button" data-quick-nav="assessments"
            class="group p-4 rounded-2xl bg-slate-50/80 hover:bg-[#0B192C] border border-slate-200/90 hover:border-[#0B192C] text-left transition-all flex items-start justify-between gap-3">
            <div class="space-y-1.5">
              <div class="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 group-hover:bg-white/15 group-hover:text-white flex items-center justify-center transition">
                <i data-lucide="file-text" class="w-4 h-4"></i>
              </div>
              <div class="text-sm font-bold text-slate-900 group-hover:text-white pt-1">Bank Soal &amp; Ujian</div>
              <div class="text-xs text-slate-500 group-hover:text-blue-200">Susun paket &amp; butir soal</div>
            </div>
            <i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-400 group-hover:text-white shrink-0 mt-1"></i>
          </button>

          <button type="button" data-quick-nav="attendance"
            class="group p-4 rounded-2xl bg-slate-50/80 hover:bg-[#0B192C] border border-slate-200/90 hover:border-[#0B192C] text-left transition-all flex items-start justify-between gap-3">
            <div class="space-y-1.5">
              <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 group-hover:bg-white/15 group-hover:text-white flex items-center justify-center transition">
                <i data-lucide="calendar-check" class="w-4 h-4"></i>
              </div>
              <div class="text-sm font-bold text-slate-900 group-hover:text-white pt-1">Absensi Murid</div>
              <div class="text-xs text-slate-500 group-hover:text-blue-200">Input harian &amp; rekap kehadiran</div>
            </div>
            <i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-400 group-hover:text-white shrink-0 mt-1"></i>
          </button>

          <button type="button" data-quick-nav="monitoring"
            class="group p-4 rounded-2xl bg-slate-50/80 hover:bg-[#0B192C] border border-slate-200/90 hover:border-[#0B192C] text-left transition-all flex items-start justify-between gap-3">
            <div class="space-y-1.5">
              <div class="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 group-hover:bg-white/15 group-hover:text-white flex items-center justify-center transition">
                <i data-lucide="monitor-check" class="w-4 h-4"></i>
              </div>
              <div class="text-sm font-bold text-slate-900 group-hover:text-white pt-1">Monitoring Asesmen</div>
              <div class="text-xs text-slate-500 group-hover:text-blue-200">Pantau online &amp; blokir</div>
            </div>
            <i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-400 group-hover:text-white shrink-0 mt-1"></i>
          </button>

          <button type="button" data-quick-nav="rekap"
            class="group p-4 rounded-2xl bg-slate-50/80 hover:bg-[#0B192C] border border-slate-200/90 hover:border-[#0B192C] text-left transition-all flex items-start justify-between gap-3">
            <div class="space-y-1.5">
              <div class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 group-hover:bg-white/15 group-hover:text-white flex items-center justify-center transition">
                <i data-lucide="award" class="w-4 h-4"></i>
              </div>
              <div class="text-sm font-bold text-slate-900 group-hover:text-white pt-1">Rekap Nilai</div>
              <div class="text-xs text-slate-500 group-hover:text-blue-200">Cetak leger &amp; unduh Excel</div>
            </div>
            <i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-400 group-hover:text-white shrink-0 mt-1"></i>
          </button>
        </div>
      </section>

      <!-- DAFTAR AKUN YANG SEDANG ONLINE (KHUSUS ROLE ADMIN) -->
      ${(() => {
        if (!admin) return "";
        const currentId = String(prof.id || prof.email || "");
        const onlineMap = new Map();
        (state.onlineUsers || []).forEach((u) => {
          if (u && u.id) onlineMap.set(String(u.id), u);
        });
        if (currentId) {
          onlineMap.set(currentId, {
            id: currentId,
            nama_lengkap: prof.nama_lengkap || "Pengguna",
            roleDisplay,
            foto_url: prof.foto_url || "",
            onlineAt: onlineMap.get(currentId)?.onlineAt || new Date().toISOString()
          });
        }
        const onlineList = Array.from(onlineMap.values()).sort((a, b) => {
          const aSelf = String(a.id) === currentId ? 0 : 1;
          const bSelf = String(b.id) === currentId ? 0 : 1;
          if (aSelf !== bSelf) return aSelf - bSelf;
          return String(a.nama_lengkap || "").localeCompare(String(b.nama_lengkap || ""), "id");
        });

        const getInitialsText = (name) => {
          const parts = String(name || "U").trim().split(/\s+/).filter(Boolean);
          if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
          return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        };

        return `
          <section class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <i data-lucide="users" class="w-4 h-4"></i>
                </div>
                <div>
                  <h2 class="text-base sm:text-lg font-extrabold text-[#0B192C]">Akun yang Sedang Online</h2>
                  <p class="text-xs text-slate-500">Daftar pengguna staf dan guru yang sedang aktif terhubung ke server SAPA.</p>
                </div>
              </div>
              <span class="sapa-badge-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>${onlineList.length} Akun Online</span>
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${onlineList
                .map((u) => {
                  const isMe = String(u.id) === currentId;
                  const initials = getInitialsText(u.nama_lengkap);
                  return `
                    <div class="p-3.5 rounded-2xl border ${
                      isMe
                        ? "bg-blue-50/70 border-blue-200/90 ring-1 ring-inset ring-blue-300/50"
                        : "bg-slate-50/70 border-slate-200/80"
                    } flex items-center gap-3 transition">
                      <div class="relative shrink-0">
                        ${
                          u.foto_url
                            ? `<img src="${escapeHtml(u.foto_url)}" alt="${escapeHtml(u.nama_lengkap)}" class="w-10 h-10 rounded-xl object-cover border border-slate-200" />`
                            : `<div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1C3766] to-[#2563EB] text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                                ${escapeHtml(initials)}
                              </div>`
                        }
                        <span class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" title="Online"></span>
                      </div>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="text-xs sm:text-sm font-bold text-slate-900 truncate">${escapeHtml(u.nama_lengkap || "Pengguna")}</span>
                          ${
                            isMe
                              ? `<span class="sapa-badge-nowrap px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">Anda &bull; Sedang Aktif</span>`
                              : `<span class="sapa-badge-nowrap px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-semibold">Online</span>`
                          }
                        </div>
                        <div class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(u.roleDisplay || "Guru")}</div>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </section>
        `;
      })()}

      <!-- DAFTAR PAKET ASESMEN TERBARU -->
      <section class="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-[#0B192C]">Daftar Paket Asesmen Terbaru</h2>
            <p class="text-xs text-slate-500 mt-0.5">Ringkasan paket asesmen terkini beserta akses langsung ke pengelolaan soal.</p>
          </div>
          <button type="button" data-quick-nav="assessments"
            class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0B192C] text-slate-700 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition">
            <span>Lihat Semua Paket</span>
            <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
          </button>
        </div>

        <!-- TAMPILAN MOBILE -->
        <div class="space-y-3 md:hidden">
          ${
            allowedAsms.length === 0
              ? `<div class="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">Belum ada paket asesmen.</div>`
              : allowedAsms
                  .slice(0, 8)
                  .map(
                    (a) => `
                    <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div class="flex items-start justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#0B192C] border border-blue-200/70 text-[11px] font-bold">
                          ${escapeHtml(a.mata_pelajaran)}
                        </span>
                        <span class="sapa-badge-nowrap px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                          a.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                        }">${a.is_active ? "Aktif" : "Nonaktif"}</span>
                      </div>
                      <div>
                        <div class="text-sm font-bold text-slate-900 leading-snug">${escapeHtml(a.judul)}</div>
                        <div class="text-xs text-slate-500 mt-1">Target: <strong class="text-slate-700">${escapeHtml(a.kelas_target || "Semua Kelas")}</strong></div>
                      </div>
                      <button type="button" data-open-assessment-questions="${a.id}"
                        class="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-semibold transition">
                        Kelola Soal
                      </button>
                    </div>
                  `
                  )
                  .join("")
          }
        </div>

        <!-- TAMPILAN DESKTOP / TABLET -->
        <div class="hidden md:block sapa-table-wrap">
          <table class="sapa-table w-full">
            <thead>
              <tr>
                <th>Judul Paket Asesmen</th>
                <th>Mata Pelajaran</th>
                <th>Target Kelas</th>
                <th class="text-center w-28">Status</th>
                <th class="text-right w-36 whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                allowedAsms.length === 0
                  ? `<tr>
                      <td colspan="5" class="py-10 text-center">
                        <div class="flex flex-col items-center justify-center gap-2 text-slate-500">
                          <i data-lucide="file-plus-2" class="w-8 h-8 text-slate-300"></i>
                          <div class="text-sm font-bold text-slate-700">Belum ada paket asesmen</div>
                          <p class="text-xs text-slate-400 max-w-md">Buat paket asesmen pertama Anda melalui menu Bank Soal &amp; Ujian agar tampil di daftar ini.</p>
                          <button type="button" data-quick-nav="asm_slm" class="mt-1 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold transition">
                            Buat Paket Asesmen
                          </button>
                        </div>
                      </td>
                    </tr>`
                  : allowedAsms
                      .slice(0, 8)
                      .map(
                        (a) => `
                      <tr>
                        <td class="font-semibold text-slate-900">${escapeHtml(a.judul)}</td>
                        <td>
                          <span class="px-2.5 py-1 rounded-lg bg-blue-50/90 text-[#0B192C] border border-blue-200/60 text-xs font-semibold inline-block">
                            ${escapeHtml(a.mata_pelajaran)}
                          </span>
                        </td>
                        <td class="text-slate-700 font-medium">${escapeHtml(a.kelas_target || "Semua Kelas")}</td>
                        <td class="text-center">
                          <span class="sapa-badge-nowrap px-2.5 py-1 rounded-lg text-xs font-semibold ${
                            a.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                          }">${a.is_active ? "Aktif" : "Nonaktif"}</span>
                        </td>
                        <td class="text-right whitespace-nowrap">
                          <button type="button" data-open-assessment-questions="${a.id}"
                            class="px-3.5 py-1.5 rounded-xl bg-[#0B192C] hover:bg-[#2563EB] text-white text-xs font-semibold shadow-2xs transition">
                            Kelola Soal
                          </button>
                        </td>
                      </tr>
                    `
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

export function bindDashboardEvents() {
  document.querySelectorAll("[data-quick-nav]").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.getAttribute("data-quick-nav")));
  });

  document.querySelectorAll("[data-open-assessment-questions]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filters.selectedAssessmentId = btn.getAttribute("data-open-assessment-questions");
      state.filters.assessmentViewMode = "detail";
      navigateTo("assessments");
      triggerRender();
    });
  });
}
