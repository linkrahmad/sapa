export function escapeHtml(val) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatScoreNumber(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

export function showToast(message, type = "info") {
  const container = document.getElementById("sapa-toast-container");
  if (!container) return;
  const colors = {
    success: "bg-emerald-600 text-white border-emerald-500",
    error: "bg-rose-600 text-white border-rose-500",
    warning: "bg-amber-500 text-slate-950 border-amber-400",
    info: "bg-slate-900 text-white border-slate-700"
  };
  const el = document.createElement("div");
  el.className = `pointer-events-auto px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-semibold transition-all duration-200 ${colors[type] || colors.info}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 250);
  }, 3400);
}

export function renderSapaLogoBadge(sizeClass = "w-12 h-12") {
  return `
    <div class="${sizeClass} rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-emerald-500 p-0.5 shadow-lg shrink-0 flex items-center justify-center">
      <div class="w-full h-full rounded-[14px] bg-slate-950/90 flex items-center justify-center text-white font-extrabold tracking-tighter text-base sm:text-lg">
        S<span class="text-amber-300">P</span>
      </div>
    </div>
  `;
}

export function generateRandomToken() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "SP";
  for (let i = 0; i < 5; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function getTodayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getDefaultMonthStartIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function formatIndonesianFullDate(input) {
  if (!input) return "-";
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  if (input instanceof Date) {
    return `${input.getDate()} ${months[input.getMonth()]} ${input.getFullYear()}`;
  }
  const clean = String(input).slice(0, 10);
  const parts = clean.split("-");
  if (parts.length === 3) {
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    if (!isNaN(y) && months[m] && !isNaN(d)) {
      return `${d} ${months[m]} ${y}`;
    }
  }
  return String(input);
}

export function formatDurationClock(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatAttendanceStatusLabel(code) {
  const c = String(code || "").toUpperCase();
  if (c === "H") return "Hadir (H)";
  if (c === "S") return "Sakit (S)";
  if (c === "I") return "Izin (I)";
  if (c === "A") return "Alpa (A)";
  return "Belum Diabsen";
}

export function formatQuestionTypeBadge(rawType) {
  const t = String(rawType || "PG").toUpperCase();
  if (t === "PG") return { code: "PG", label: "Pilihan Ganda", cls: "bg-blue-50 text-blue-700 border-blue-200/80" };
  if (t === "PGK") return { code: "PGK", label: "Pilihan Ganda Kompleks", cls: "bg-indigo-50 text-indigo-700 border-indigo-200/80" };
  if (t === "BS") return { code: "BS", label: "Benar / Salah", cls: "bg-purple-50 text-purple-700 border-purple-200/80" };
  if (t === "ISIAN") return { code: "ISIAN", label: "Isian Singkat", cls: "bg-amber-50 text-amber-800 border-amber-200/80" };
  if (t === "JODOH") return { code: "JODOH", label: "Menjodohkan", cls: "bg-emerald-50 text-emerald-800 border-emerald-200/80" };
  if (t === "URAIAN") return { code: "URAIAN", label: "Uraian", cls: "bg-teal-50 text-teal-800 border-teal-200/80" };
  return { code: t, label: t, cls: "bg-slate-100 text-slate-700 border-slate-200" };
}

export function getProfileInitials(fullName) {
  const parts = String(fullName || "S").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const TEACHER_BIODATA_KEY = "sapa_teacher_biodata_v1";

export function loadAllTeacherExtraProfiles() {
  try {
    const raw = localStorage.getItem(TEACHER_BIODATA_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getTeacherExtraProfile(profile) {
  if (!profile) return { fotoUrl: "", ttl: "", jenisKelamin: "", pendidikan: "", noHp: "", alamat: "", bio: "" };
  const map = loadAllTeacherExtraProfiles();
  const byId = profile.id ? map[String(profile.id)] : null;
  const byEmail = profile.email ? map[String(profile.email).toLowerCase()] : null;
  const local = byId || byEmail || {};
  return {
    fotoUrl: String(profile.foto_url || profile.avatar_url || local.fotoUrl || "").trim(),
    ttl: String(profile.tempat_tanggal_lahir || profile.ttl || local.ttl || "").trim(),
    jenisKelamin: String(profile.jenis_kelamin || local.jenisKelamin || "").trim(),
    pendidikan: String(profile.pendidikan || local.pendidikan || "").trim(),
    noHp: String(profile.no_hp || local.noHp || "").trim(),
    alamat: String(profile.alamat || local.alamat || "").trim(),
    bio: String(profile.deskripsi || profile.bio || local.bio || "").trim()
  };
}

export function saveTeacherExtraProfile(profileKeyList, extraData) {
  try {
    const map = loadAllTeacherExtraProfiles();
    profileKeyList.filter(Boolean).forEach((k) => {
      map[String(k)] = { ...(map[String(k)] || {}), ...extraData };
    });
    localStorage.setItem(TEACHER_BIODATA_KEY, JSON.stringify(map));
  } catch {}
}
