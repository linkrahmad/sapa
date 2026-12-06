import { SUBJECT_OPTIONS, DEFAULT_SCHOOL_IDENTITY } from "../lib/config.js";
import { getSupabaseClient } from "../lib/supabase.js";
import { state, triggerRender } from "../state/store.js";
import { showToast } from "../utils/formatters.js";

/**
 * Sinkronisasi data dari Supabase secara role-aware.
 * Untuk murid: mengutamakan view `questions_student` agar kunci_jawaban tidak terkirim ke client.
 */
export async function fetchAllData(notify = false) {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient) return;

  state.syncing = true;
  triggerRender();

  const isStudent = state.session?.role === "student";

  try {
    const questionsQuery = isStudent
      ? supabaseClient.from("questions_student").select("*").order("urutan", { ascending: true })
      : supabaseClient.from("questions").select("*").order("urutan", { ascending: true });

    const [clsRes, subRes, stuRes, profRes, asmRes, qRes, sesRes, attRes] = await Promise.all([
      supabaseClient.from("classes").select("*").order("nama_kelas", { ascending: true }),
      supabaseClient.from("subjects").select("*").order("nama_mapel", { ascending: true }),
      isStudent
        ? supabaseClient.from("students").select("id,nama_lengkap,kelas,jenis_kelamin,foto_url,is_blocked,active_session_id,active_device_info,last_active_at").eq("id", state.session.student.id)
        : supabaseClient.from("students").select("*").order("nama_lengkap", { ascending: true }),
      isStudent
        ? Promise.resolve({ data: [], error: null })
        : supabaseClient.from("profiles").select("*").order("nama_lengkap", { ascending: true }),
      supabaseClient.from("assessments").select("*").order("created_at", { ascending: false }),
      questionsQuery,
      isStudent
        ? supabaseClient.from("exam_sessions").select("*").eq("student_id", state.session.student.id)
        : supabaseClient.from("exam_sessions").select("*"),
      isStudent
        ? Promise.resolve({ data: [], error: null })
        : supabaseClient.from("attendance").select("*").order("tanggal", { ascending: false })
    ]);

    if (Array.isArray(clsRes.data)) state.data.classes = clsRes.data;

    if (!subRes.error && Array.isArray(subRes.data)) {
      state.data.subjects = subRes.data;
    } else {
      try {
        const cachedSub = localStorage.getItem("sapa_subjects_fallback_v1");
        if (cachedSub) {
          state.data.subjects = JSON.parse(cachedSub);
        } else if (state.data.subjects.length === 0) {
          state.data.subjects = SUBJECT_OPTIONS
            .filter((s) => s !== "LAINNYA (ISI MANUAL)")
            .map((s, idx) => ({
              id: "local_sub_" + (idx + 1),
              nama_mapel: s,
              kode_mapel: s.split(/\s+/).map((w) => w[0]).join("").slice(0, 6)
            }));
        }
      } catch (_) {}
    }

    if (Array.isArray(stuRes.data)) {
      state.data.students = stuRes.data;
      if (isStudent && stuRes.data[0]) {
        state.session.student = { ...state.session.student, ...stuRes.data[0] };
      }
    }
    if (!isStudent && Array.isArray(profRes.data)) state.data.profiles = profRes.data;
    if (Array.isArray(asmRes.data)) state.data.assessments = asmRes.data;

    // Penanganan questions (fallback jika view questions_student belum dibuat di Supabase)
    if (!qRes.error && Array.isArray(qRes.data)) {
      state.data.questions = qRes.data;
    } else if (isStudent && qRes.error) {
      const fallbackQ = await supabaseClient
        .from("questions")
        .select("id,assessment_id,urutan,tipe,stimulus_bacaan,stimulus_img_url,pertanyaan,opsi_a,opsi_b,opsi_c,opsi_d,opsi_img_a,opsi_img_b,opsi_img_c,opsi_img_d,opsi_json,poin,gambar_url,stimulus_group")
        .order("urutan", { ascending: true });
      if (Array.isArray(fallbackQ.data)) {
        state.data.questions = fallbackQ.data;
      }
    }

    if (Array.isArray(sesRes.data)) state.data.exam_sessions = sesRes.data;
    if (!isStudent && Array.isArray(attRes.data)) state.data.attendance = attRes.data;

    // Muat teacher_administrations & student_manual_scores secara graceful (opsional jika tabel belum ada)
    if (!isStudent) {
      try {
        const admRes = await supabaseClient
          .from("teacher_administrations")
          .select("*")
          .order("updated_at", { ascending: false });
        if (!admRes.error && Array.isArray(admRes.data)) {
          state.data.teacher_administrations = admRes.data;
        }
      } catch (_) {}

      try {
        const msRes = await supabaseClient.from("student_manual_scores").select("*");
        if (!msRes.error && Array.isArray(msRes.data)) {
          state.data.student_manual_scores = msRes.data;
        } else {
          const rawMs = localStorage.getItem("sapa_manual_scores_v1");
          if (rawMs) state.data.student_manual_scores = JSON.parse(rawMs) || [];
        }
      } catch (_) {
        try {
          const rawMs = localStorage.getItem("sapa_manual_scores_v1");
          if (rawMs) state.data.student_manual_scores = JSON.parse(rawMs) || [];
        } catch (_) {}
      }
    }

    // Muat school_settings
    try {
      const setRes = await supabaseClient.from("school_settings").select("*").eq("id", 1).maybeSingle();
      if (setRes.data) {
        const d = setRes.data;
        state.settings.school = {
          ...DEFAULT_SCHOOL_IDENTITY,
          ...state.settings.school,
          govLine1: d.gov_line1 || state.settings.school.govLine1 || DEFAULT_SCHOOL_IDENTITY.govLine1,
          govLine2: d.gov_line2 || state.settings.school.govLine2 || DEFAULT_SCHOOL_IDENTITY.govLine2,
          schoolName: d.nama_sekolah || state.settings.school.schoolName || DEFAULT_SCHOOL_IDENTITY.schoolName,
          schoolAddress: d.alamat_sekolah || state.settings.school.schoolAddress || DEFAULT_SCHOOL_IDENTITY.schoolAddress,
          schoolCity: d.kota || state.settings.school.schoolCity || DEFAULT_SCHOOL_IDENTITY.schoolCity,
          maxImageSizeMB: Number(d.max_image_size_mb || state.settings.school.maxImageSizeMB || 2),
          namaKepsek: d.nama_kepsek ?? state.settings.school.namaKepsek ?? "",
          nipKepsek: d.nip_kepsek ?? state.settings.school.nipKepsek ?? ""
        };
        state.settings.maxImageSizeMB = state.settings.school.maxImageSizeMB;
        localStorage.setItem("sapa_principal_settings_v1", JSON.stringify(state.settings.school));
        if (d.kktp_per_kelas_json && typeof d.kktp_per_kelas_json === "object") {
          state.settings.classKktp = { ...d.kktp_per_kelas_json, ...(state.settings.classKktp || {}) };
          localStorage.setItem("sapa_class_kktp_settings_v1", JSON.stringify(state.settings.classKktp));
        }
      }
    } catch (_) {}

    state.lastSyncAt = new Date().toISOString();
    state.syncJustCompleted = true;
    setTimeout(() => {
      state.syncJustCompleted = false;
      const activeEl = document.activeElement;
      const isEditing = activeEl && ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName);
      if (!isEditing) triggerRender();
    }, 2500);

    if (notify) showToast("Data berhasil disinkronkan dari server.", "success");
  } catch (err) {
    if (notify) showToast("Gagal menyinkronkan data: " + (err.message || "Kesalahan jaringan"), "error");
  } finally {
    state.syncing = false;
    triggerRender();
  }
}
