import { FORCE_LOGOUT_PREFIX } from "../lib/config.js";
import { getSupabaseClient } from "../lib/supabase.js";
import { state, triggerRender } from "../state/store.js";
import { showToast } from "../utils/formatters.js";
import { fetchAllData, startAutoSync, stopAutoSync } from "./dataService.js";
import { loadUserPrintIdentityFromStorageOrProfile } from "./printIdentityService.js";

let heartbeatIntervalId = null;
let staffPresenceChannel = null;

function isStaffAdmin(profile) {
  const roleVal = String(profile?.role || "").toLowerCase();
  const jenisVal = String(profile?.jenis_guru || "").toLowerCase();
  return roleVal === "admin" || roleVal === "superadmin" || jenisVal.includes("admin");
}

const ONLINE_HISTORY_KEY = "sapa_online_history_v1";

export function getOnlineHistoryMap() {
  try {
    const raw = localStorage.getItem(ONLINE_HISTORY_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch (_) {
    return {};
  }
}

function recordOnlineHistory(entries) {
  try {
    const map = getOnlineHistoryMap();
    const nowIso = new Date().toISOString();
    entries.forEach((u) => {
      if (!u || !u.id) return;
      const key = String(u.id);
      const prev = map[key] || {};
      map[key] = {
        id: key,
        nama_lengkap: u.nama_lengkap || prev.nama_lengkap || "Pengguna",
        roleDisplay: u.roleDisplay || prev.roleDisplay || "Guru",
        onlineAt: u.onlineAt || prev.onlineAt || nowIso,
        lastOnlineAt: nowIso
      };
    });
    localStorage.setItem(ONLINE_HISTORY_KEY, JSON.stringify(map));
  } catch (_) {}
}

export async function sendAdminAccountControl(targetId, action) {
  const supabaseClient = getSupabaseClient();
  const idStr = String(targetId || "");
  if (!idStr || !supabaseClient) return false;

  try {
    if (action === "block" || action === "unblock") {
      const nextStatus = action === "block" ? "Nonaktif" : "Aktif";
      const { error } = await supabaseClient.from("profiles").update({ status: nextStatus }).eq("id", idStr);
      if (error) throw error;
      state.data.profiles = (state.data.profiles || []).map((p) =>
        String(p.id) === idStr ? { ...p, status: nextStatus } : p
      );
    }

    if ((action === "force_logout" || action === "block") && staffPresenceChannel) {
      await staffPresenceChannel.send({
        type: "broadcast",
        event: "admin-control",
        payload: {
          targetId: idStr,
          action,
          by: state.session?.profile?.nama_lengkap || "Administrator"
        }
      });
    }

    if (action === "force_logout" || action === "block") {
      const leaving = (state.onlineUsers || []).find((u) => String(u.id) === idStr);
      if (leaving) recordOnlineHistory([leaving]);
      state.onlineUsers = (state.onlineUsers || []).filter((u) => String(u.id) !== idStr);
    }

    const msgMap = {
      force_logout: "Akun berhasil di-logout secara paksa.",
      block: "Akun berhasil diblokir dan sesi aktifnya dihentikan.",
      unblock: "Blokir akun berhasil dibuka. Akun kini dapat login kembali."
    };
    showToast(msgMap[action] || "Tindakan berhasil dijalankan.", "success");
    triggerRender();
    return true;
  } catch (err) {
    showToast("Gagal memproses tindakan akun: " + (err.message || "Kesalahan jaringan"), "error");
    return false;
  }
}

export function stopStaffPresence() {
  if (staffPresenceChannel) {
    try {
      const supabaseClient = getSupabaseClient();
      staffPresenceChannel.untrack?.();
      supabaseClient?.removeChannel?.(staffPresenceChannel);
    } catch (_) {}
    staffPresenceChannel = null;
  }
  state.onlineUsers = [];
}

export function startStaffPresence(profile) {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient || typeof supabaseClient.channel !== "function" || !profile) return;

  stopStaffPresence();
  const userKey = String(profile.id || profile.email || "staff");
  const roleDisplay = isStaffAdmin(profile)
    ? "Administrator Sekolah"
    : String(profile.jenis_guru || "Guru").trim();

  recordOnlineHistory([{ id: userKey, nama_lengkap: profile.nama_lengkap || "Pengguna", roleDisplay, onlineAt: new Date().toISOString() }]);

  try {
    const channel = supabaseClient.channel("sapa-staff-presence", {
      config: { presence: { key: userKey } }
    });

    channel.on("presence", { event: "sync" }, () => {
      try {
        const presenceState = channel.presenceState() || {};
        const byId = new Map();
        Object.values(presenceState).forEach((entries) => {
          if (!Array.isArray(entries)) return;
          entries.forEach((entry) => {
            if (!entry || !entry.id) return;
            byId.set(String(entry.id), entry);
          });
        });
        const nextList = Array.from(byId.values());
        recordOnlineHistory(nextList);

        const prevIds = (state.onlineUsers || []).map((u) => String(u.id)).sort().join(",");
        const nextIds = nextList.map((u) => String(u.id)).sort().join(",");
        state.onlineUsers = nextList;

        if (prevIds !== nextIds && state.activeMenu === "dashboard") {
          const activeEl = document.activeElement;
          const isEditing = activeEl && ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName);
          if (!isEditing) triggerRender();
        }
      } catch (_) {}
    });

    channel.on("broadcast", { event: "admin-control" }, async ({ payload }) => {
      if (!payload || String(payload.targetId) !== userKey) return;
      if (payload.action === "force_logout" || payload.action === "block") {
        await logoutSession(true);
        state._authAlertModal = {
          open: true,
          title: payload.action === "block" ? "Akun Diblokir Administrator" : "Sesi Diakhiri Administrator",
          message:
            payload.action === "block"
              ? "Akun Anda telah diblokir sementara oleh Administrator Sekolah. Hubungi Admin untuk membuka blokir."
              : "Sesi login Anda telah diakhiri secara paksa oleh Administrator Sekolah."
        };
        triggerRender();
      }
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        try {
          await channel.track({
            id: String(profile.id || userKey),
            nama_lengkap: profile.nama_lengkap || "Pengguna",
            roleDisplay,
            foto_url: profile.foto_url || "",
            onlineAt: new Date().toISOString()
          });
        } catch (_) {}
      }
    });

    staffPresenceChannel = channel;
  } catch (_) {}
}

export async function handleStaffLogin(identifierInput, passwordInput) {
  const idClean = String(identifierInput || "").trim();
  const pwClean = String(passwordInput || "").trim();
  if (!idClean || !pwClean) return;

  const supabaseClient = getSupabaseClient();
  state.loading = true;
  triggerRender();

  try {
    if (!supabaseClient) throw new Error("Koneksi database belum dikonfigurasi.");

    let matched = null;

    // 1. Prioritas: Coba RPC verify_staff_login jika tersedia di server
    try {
      const rpcRes = await supabaseClient.rpc("verify_staff_login", {
        p_identifier: idClean,
        p_password: pwClean
      });
      if (!rpcRes.error && rpcRes.data) {
        const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
        if (row && row.id) {
          matched = row;
        }
      }
    } catch (_) {}

    // 2. Fallback sesuai referensi index.html: query profiles + pencocokan password_plain / Supabase Auth
    if (!matched) {
      const { data: profiles, error } = await supabaseClient.from("profiles").select("*");
      if (error) throw error;

      const candidate = (profiles || []).find((p) => {
        const em = String(p.email || "").trim().toLowerCase();
        const nip = String(p.nip || "").trim();
        return em === idClean.toLowerCase() || (nip && nip === idClean);
      });

      if (!candidate) {
        state._authAlertModal = {
          open: true,
          title: "Akun Tidak Ditemukan",
          message: "Email atau NIP yang Anda masukkan tidak terdaftar di sistem SAPA."
        };
        return;
      }

      if (String(candidate.status || "Aktif") === "Nonaktif") {
        state._authAlertModal = {
          open: true,
          title: "Akun Dinonaktifkan",
          message: "Akun Anda saat ini berstatus Nonaktif. Silakan hubungi Administrator sekolah."
        };
        return;
      }

      let authSuccess = false;
      if (candidate.password_plain && String(candidate.password_plain) === pwClean) {
        authSuccess = true;
      } else if (supabaseClient.auth && candidate.email) {
        const { error: authErr } = await supabaseClient.auth.signInWithPassword({
          email: candidate.email,
          password: pwClean
        });
        if (!authErr) authSuccess = true;
      }

      if (!authSuccess) {
        state._authAlertModal = {
          open: true,
          title: "Kata Sandi Salah",
          message: "Kata sandi yang Anda masukkan tidak sesuai. Silakan periksa kembali."
        };
        return;
      }
      matched = candidate;
    }

    if (String(matched.status || "Aktif") === "Nonaktif") {
      state._authAlertModal = {
        open: true,
        title: "Akun Dinonaktifkan",
        message: "Akun Anda saat ini berstatus Nonaktif. Silakan hubungi Administrator sekolah."
      };
      return;
    }

    state.session = { role: "staff", profile: matched };
    state.settings.printIdentity = loadUserPrintIdentityFromStorageOrProfile(matched);
    localStorage.setItem("sapa_staff_session_v1", JSON.stringify(matched));
    startStaffPresence(matched);
    startAutoSync();
    await fetchAllData(false);
    showToast(`Selamat datang, ${matched.nama_lengkap}!`, "success");
  } catch (err) {
    state._authAlertModal = {
      open: true,
      title: "Gagal Masuk",
      message: err.message || "Terjadi kendala saat menghubungkan ke server."
    };
  } finally {
    state.loading = false;
    triggerRender();
  }
}

export async function handleStudentLogin(tokenInput) {
  const tk = String(tokenInput || "").trim().toUpperCase();
  if (!tk) return;

  const supabaseClient = getSupabaseClient();
  state.loading = true;
  triggerRender();

  try {
    if (!supabaseClient) throw new Error("Koneksi database belum dikonfigurasi.");

    const { data: students, error } = await supabaseClient
      .from("students")
      .select("*")
      .or(`token.ilike.${tk},access_code.ilike.${tk}`);

    if (error) throw error;

    const matched = (students || []).find(
      (s) =>
        String(s.token || "").trim().toUpperCase() === tk ||
        String(s.access_code || "").trim().toUpperCase() === tk
    );

    if (!matched) {
      state._authAlertModal = {
        open: true,
        title: "Kode TOKEN Tidak Valid",
        message: "Kode TOKEN yang Anda masukkan tidak ditemukan. Periksa kembali kartu peserta ujian Anda."
      };
      return;
    }

    if (matched.is_blocked) {
      state._authAlertModal = {
        open: true,
        title: "Akun Ujian Terblokir",
        message: "Akses ujian Anda sedang dikunci oleh pengawas. Silakan lapor kepada guru/pengawas ruangan."
      };
      return;
    }

    const deviceSid = "dev_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    const deviceLabel = navigator.userAgent.includes("Mobile") ? "Perangkat Seluler" : "Komputer / Laptop";

    await supabaseClient
      .from("students")
      .update({
        active_session_id: deviceSid,
        active_device_info: deviceLabel,
        last_active_at: new Date().toISOString()
      })
      .eq("id", matched.id);

    matched.active_session_id = deviceSid;
    matched.active_device_info = deviceLabel;

    state.session = { role: "student", student: matched, deviceSid };
    localStorage.setItem("sapa_student_session_v1", JSON.stringify({ student: matched, deviceSid }));
    startStudentHeartbeat();
    await fetchAllData(false);
    showToast(`Halo, ${matched.nama_lengkap}!`, "success");
  } catch (err) {
    state._authAlertModal = {
      open: true,
      title: "Gagal Masuk Portal Murid",
      message: err.message || "Terjadi gangguan jaringan."
    };
  } finally {
    state.loading = false;
    triggerRender();
  }
}

export function startStudentHeartbeat() {
  if (heartbeatIntervalId) clearInterval(heartbeatIntervalId);
  heartbeatIntervalId = setInterval(async () => {
    const supabaseClient = getSupabaseClient();
    if (!state.session || state.session.role !== "student" || !supabaseClient) return;
    const stu = state.session.student;
    try {
      const { data } = await supabaseClient.from("students").select("*").eq("id", stu.id).maybeSingle();
      if (data) {
        const devInfo = String(data.active_device_info || "");
        if (devInfo.startsWith(FORCE_LOGOUT_PREFIX) || data.is_blocked) {
          state._activeExam = null;
          await logoutSession(true);
          state._authAlertModal = {
            open: true,
            title: data.is_blocked ? "Akses Ujian Diblokir Pengawas" : "Sesi Perangkat Direset",
            message: data.is_blocked
              ? "Akun Anda telah diblokir oleh pengawas. Silakan hubungi guru Anda."
              : "Sesi perangkat Anda telah direset oleh pengawas. Silakan masuk kembali menggunakan TOKEN."
          };
          triggerRender();
          return;
        }
      }
      await supabaseClient
        .from("students")
        .update({ last_active_at: new Date().toISOString() })
        .eq("id", stu.id);
    } catch (_) {}
  }, 25000);
}

export async function logoutSession(silent = false) {
  stopStaffPresence();
  stopAutoSync();
  if (heartbeatIntervalId) {
    clearInterval(heartbeatIntervalId);
    heartbeatIntervalId = null;
  }
  const supabaseClient = getSupabaseClient();
  if (state.session?.role === "student" && state.session.student && supabaseClient) {
    try {
      await supabaseClient
        .from("students")
        .update({ active_session_id: null, active_device_info: null })
        .eq("id", state.session.student.id);
    } catch (_) {}
  }
  localStorage.removeItem("sapa_staff_session_v1");
  localStorage.removeItem("sapa_student_session_v1");
  state.session = null;
  state._activeExam = null;
  state._portalFullscreenAlert = { open: false, reason: "" };
  state._preExamPrayerModal = { open: false, assessmentId: "", title: "", mapel: "", durasi: 60, isResume: false };
  state._postExamThanksModal = { open: false, title: "", mapel: "", isAutoTimeout: false };
  if (!silent) showToast("Anda telah keluar dari aplikasi.", "info");
  triggerRender();
}

export async function restoreSavedSession() {
  try {
    const savedStaff = localStorage.getItem("sapa_staff_session_v1");
    if (savedStaff) {
      const prof = JSON.parse(savedStaff);
      if (prof && prof.id) {
        state.session = { role: "staff", profile: prof };
        state.settings.printIdentity = loadUserPrintIdentityFromStorageOrProfile(prof);
        startStaffPresence(prof);
        startAutoSync();
        triggerRender();
        await fetchAllData(false);
        return true;
      }
    }

    const savedStu = localStorage.getItem("sapa_student_session_v1");
    if (savedStu) {
      const parsed = JSON.parse(savedStu);
      if (parsed?.student?.id) {
        state.session = { role: "student", student: parsed.student, deviceSid: parsed.deviceSid };
        startStudentHeartbeat();
        triggerRender();
        await fetchAllData(false);
        return true;
      }
    }
  } catch (_) {}
  return false;
}
