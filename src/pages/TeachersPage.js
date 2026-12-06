import { getSupabaseClient } from "../lib/supabase.js";
import { state, triggerRender } from "../state/store.js";
import { escapeHtml, showToast } from "../utils/formatters.js";
import { isAdminUser, getTeacherRoleChoices, getMasterSubjectNames } from "../utils/permissions.js";
import { fetchAllData } from "../services/dataService.js";

export function renderTeachersPage() {
  const currentProf = state.session?.profile || {};
  const isCurrentAccount = (p) =>
    (currentProf.id && String(p.id) === String(currentProf.id)) ||
    (currentProf.email && String(p.email || "").toLowerCase() === String(currentProf.email).toLowerCase());

  const fMode = state.filters.teacherFilter || "ALL";
  let teachers = (state.data.profiles || []).filter((p) => !isAdminUser(p) || isCurrentAccount(p));
  if (fMode === "SELF") {
    teachers = teachers.filter((p) => isCurrentAccount(p));
  } else if (fMode === "ACTIVE") {
    teachers = teachers.filter((p) => String(p.status || "Aktif") === "Aktif");
  }
  // Urutkan akun yang sedang login ke paling atas
  teachers = [...teachers].sort((a, b) => (isCurrentAccount(b) ? 1 : 0) - (isCurrentAccount(a) ? 1 : 0));

  return `
    <div class="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">Manajemen Akun Guru</h2>
          <p class="text-xs sm:text-sm text-slate-500">Atur penugasan kelas ampuhan, mata pelajaran, dan pantau akun yang sedang aktif login.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
            <button type="button" data-teacher-filter="ALL" class="px-3 py-1.5 rounded-lg text-xs font-bold ${fMode === "ALL" ? "bg-[#0B192C] text-white" : "text-slate-600"}">Semua</button>
            <button type="button" data-teacher-filter="SELF" class="px-3 py-1.5 rounded-lg text-xs font-bold ${fMode === "SELF" ? "bg-[#2563EB] text-white" : "text-slate-600"}">Akun Anda</button>
            <button type="button" data-teacher-filter="ACTIVE" class="px-3 py-1.5 rounded-lg text-xs font-bold ${fMode === "ACTIVE" ? "bg-emerald-600 text-white" : "text-slate-600"}">Aktif</button>
          </div>
          <button type="button" id="btn-open-add-teacher" class="min-h-[42px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-xs">
            <i data-lucide="user-plus" class="w-4 h-4"></i>
            <span>Tambah Guru</span>
          </button>
        </div>
      </div>

      <div class="sapa-table-wrap">
        <table class="sapa-table">
          <thead>
            <tr>
              <th>Nama Guru &amp; NIP</th>
              <th>Email Login</th>
              <th>Jenis / Mapel</th>
              <th>Kelas Ampuhan</th>
              <th class="text-center">Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${
              teachers.length === 0
                ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">Belum ada data guru.</td></tr>`
                : teachers
                    .map((t) => {
                      const mapelList = Array.isArray(t.mapel_ampuhan) ? t.mapel_ampuhan : [];
                      const isSelf = isCurrentAccount(t);
                      return `
                        <tr class="${isSelf ? "bg-blue-50/70 ring-1 ring-inset ring-blue-300/60" : ""}">
                          <td>
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="font-bold text-slate-900">${escapeHtml(t.nama_lengkap)}</span>
                              ${
                                isSelf
                                  ? `<span class="sapa-badge-nowrap gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold">
                                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                      Sedang Aktif &bull; Akun Anda
                                    </span>`
                                  : ""
                              }
                            </div>
                            <div class="text-xs text-slate-500">NIP. ${escapeHtml(t.nip || "-")}</div>
                          </td>
                          <td class="text-xs font-mono">${escapeHtml(t.email)}</td>
                          <td>
                            <div class="text-xs font-semibold text-slate-800">${escapeHtml(t.jenis_guru || "GURU KELAS")}</div>
                            ${
                              mapelList.length > 0
                                ? `<div class="text-[11px] text-blue-700 mt-0.5">${escapeHtml(mapelList.join(", "))}</div>`
                                : ""
                            }
                          </td>
                          <td class="text-xs">${escapeHtml(t.kelas_ampuhan || "Semua Kelas")}</td>
                          <td class="text-center">
                            <span class="sapa-badge-nowrap px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              String(t.status || "Aktif") === "Aktif" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                            }">${escapeHtml(t.status || "Aktif")}</span>
                          </td>
                          <td class="text-right space-x-1.5 whitespace-nowrap">
                            <button type="button" data-edit-teacher="${t.id}" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Edit</button>
                            <button type="button" data-delete-teacher="${t.id}" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-semibold">Hapus</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderTeacherModals() {
  let html = "";
  if (state.modals.teacherModal?.open) {
    const tm = state.modals.teacherModal;
    const roleChoices = getTeacherRoleChoices();
    const allClasses = state.data.classes.map((c) => c.nama_kelas).filter(Boolean);
    const subjectNames = getMasterSubjectNames().filter((s) => s !== "LAINNYA (ISI MANUAL)");
    const isGuruKelas = String(tm.jenisGuru || "").toUpperCase() === "GURU KELAS";

    html += `
      <div class="fixed inset-0 z-[100020] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        <form id="form-save-teacher" class="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 my-auto">
          <h3 class="text-base font-extrabold text-[#0B192C]">${tm.editId ? "Edit Akun Guru" : "Tambah Akun Guru"}</h3>
          <div class="space-y-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap &amp; Gelar</label>
              <input type="text" id="input-teacher-nama" required value="${escapeHtml(tm.nama)}" placeholder="Contoh: Budi Santoso, S.Pd"
                class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Email Login</label>
                <input type="email" id="input-teacher-email" required value="${escapeHtml(tm.email)}" placeholder="guru@sekolah.sch.id"
                  class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">NIP (Opsional)</label>
                <input type="text" id="input-teacher-nip" value="${escapeHtml(tm.nip)}" placeholder="NIP / NUPTK"
                  class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Kata Sandi ${tm.editId ? "(Kosongkan jika tetap)" : ""}</label>
                <input type="text" id="input-teacher-password" ${tm.editId ? "" : "required"} value="${escapeHtml(tm.password)}" placeholder="Minimal 6 karakter"
                  class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Status Akun</label>
                <select id="input-teacher-status" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="Aktif" ${tm.status === "Aktif" ? "selected" : ""}>Aktif</option>
                  <option value="Nonaktif" ${tm.status === "Nonaktif" ? "selected" : ""}>Nonaktif</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Jenis Guru</label>
              <select id="input-teacher-jenis" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                ${roleChoices.map((r) => `<option value="${escapeHtml(r)}" ${tm.jenisGuru === r ? "selected" : ""}>${escapeHtml(r)}</option>`).join("")}
              </select>
            </div>

            ${
              tm.jenisGuru === "GURU MAPEL LAINNYA"
                ? `<div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Nama Jenis Guru Kustom</label>
                    <input type="text" id="input-teacher-custom-jenis" required value="${escapeHtml(tm.customJenisGuru)}" placeholder="Contoh: GURU SENI BUDAYA"
                      class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase" />
                  </div>`
                : ""
            }

            ${
              isGuruKelas
                ? `<div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Mata Pelajaran yang Diampu (Guru Kelas dapat pilih beberapa)</label>
                    <div class="max-h-36 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      ${subjectNames
                        .map((m) => {
                          const checked = (tm.mapelAmpuhan || []).includes(m);
                          return `
                            <label class="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                              <input type="checkbox" class="chk-teacher-mapel rounded" value="${escapeHtml(m)}" ${checked ? "checked" : ""} />
                              <span class="truncate">${escapeHtml(m)}</span>
                            </label>
                          `;
                        })
                        .join("")}
                    </div>
                  </div>`
                : ""
            }

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Kelas Ampuhan (Kosongkan untuk akses Semua Kelas)</label>
              <div class="max-h-32 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                ${allClasses
                  .map((c) => {
                    const checked = (tm.kelasAmpuhan || []).includes(c);
                    return `
                      <label class="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input type="checkbox" class="chk-teacher-kelas rounded" value="${escapeHtml(c)}" ${checked ? "checked" : ""} />
                        <span class="truncate">${escapeHtml(c)}</span>
                      </label>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="btn-cancel-teacher" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold">Simpan Akun</button>
          </div>
        </form>
      </div>
    `;
  }

  if (state.modals.deleteTeacherModal?.open && state.modals.deleteTeacherModal.teacherObj) {
    const obj = state.modals.deleteTeacherModal.teacherObj;
    html += `
      <div class="fixed inset-0 z-[100020] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200">
          <h3 class="text-base font-extrabold text-rose-700">Hapus Akun Guru?</h3>
          <p class="text-xs sm:text-sm text-slate-600">Anda yakin ingin menghapus akun <strong>${escapeHtml(obj.nama_lengkap)}</strong>?</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="btn-cancel-delete-teacher" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
            <button type="button" id="btn-confirm-delete-teacher" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">Ya, Hapus</button>
          </div>
        </div>
      </div>
    `;
  }
  return html;
}

export function bindTeachersEvents() {
  document.querySelectorAll("[data-teacher-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filters.teacherFilter = btn.getAttribute("data-teacher-filter");
      triggerRender();
    });
  });

  document.getElementById("btn-open-add-teacher")?.addEventListener("click", () => {
    state.modals.teacherModal = {
      open: true,
      editId: null,
      nama: "",
      email: "",
      nip: "",
      password: "",
      status: "Aktif",
      jenisGuru: "GURU KELAS",
      customJenisGuru: "",
      kelasAmpuhan: [],
      mapelAmpuhan: []
    };
    triggerRender();
  });

  document.querySelectorAll("[data-edit-teacher]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = state.data.profiles.find((p) => String(p.id) === String(btn.getAttribute("data-edit-teacher")));
      if (t) {
        const roleChoices = getTeacherRoleChoices();
        const isPreset = roleChoices.includes(t.jenis_guru);
        const mapelList = Array.isArray(t.mapel_ampuhan)
          ? t.mapel_ampuhan
          : typeof t.mapel_ampuhan === "string" && t.mapel_ampuhan.trim()
          ? t.mapel_ampuhan.split(",").map((s) => s.trim()).filter(Boolean)
          : [];
        state.modals.teacherModal = {
          open: true,
          editId: t.id,
          nama: t.nama_lengkap || "",
          email: t.email || "",
          nip: t.nip || "",
          password: "",
          status: t.status || "Aktif",
          jenisGuru: isPreset ? t.jenis_guru : "GURU MAPEL LAINNYA",
          customJenisGuru: isPreset ? "" : t.jenis_guru || "",
          kelasAmpuhan: t.kelas_ampuhan ? String(t.kelas_ampuhan).split(",").map((s) => s.trim()).filter(Boolean) : [],
          mapelAmpuhan: mapelList
        };
        triggerRender();
      }
    });
  });

  document.querySelectorAll("[data-delete-teacher]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = state.data.profiles.find((p) => String(p.id) === String(btn.getAttribute("data-delete-teacher")));
      if (t) {
        state.modals.deleteTeacherModal = { open: true, teacherObj: t };
        triggerRender();
      }
    });
  });

  document.getElementById("input-teacher-jenis")?.addEventListener("change", (e) => {
    state.modals.teacherModal.jenisGuru = e.target.value;
    triggerRender();
  });

  document.getElementById("btn-cancel-teacher")?.addEventListener("click", () => {
    state.modals.teacherModal.open = false;
    triggerRender();
  });

  document.getElementById("form-save-teacher")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const supabaseClient = getSupabaseClient();
    if (!supabaseClient) return;

    const jenisSel = document.getElementById("input-teacher-jenis")?.value || "GURU KELAS";
    const finalJenis =
      jenisSel === "GURU MAPEL LAINNYA"
        ? String(document.getElementById("input-teacher-custom-jenis")?.value || "GURU MAPEL").trim().toUpperCase()
        : jenisSel;

    const selectedClasses = Array.from(document.querySelectorAll(".chk-teacher-kelas:checked")).map((c) => c.value);
    const selectedMapel = Array.from(document.querySelectorAll(".chk-teacher-mapel:checked")).map((c) => c.value);

    const payload = {
      nama_lengkap: document.getElementById("input-teacher-nama")?.value.trim(),
      email: document.getElementById("input-teacher-email")?.value.trim().toLowerCase(),
      nip: document.getElementById("input-teacher-nip")?.value.trim() || null,
      status: document.getElementById("input-teacher-status")?.value || "Aktif",
      role: "guru",
      jenis_guru: finalJenis,
      kelas_ampuhan: selectedClasses.length > 0 ? selectedClasses.join(", ") : "Semua Kelas",
      mapel_ampuhan: selectedMapel
    };

    const pw = document.getElementById("input-teacher-password")?.value.trim();
    if (pw) payload.password_plain = pw;

    const editId = state.modals.teacherModal.editId;
    let { error } = editId
      ? await supabaseClient.from("profiles").update(payload).eq("id", editId)
      : await supabaseClient.from("profiles").insert([payload]);

    if (error && /mapel_ampuhan/i.test(String(error.message || ""))) {
      delete payload.mapel_ampuhan;
      const retry = editId
        ? await supabaseClient.from("profiles").update(payload).eq("id", editId)
        : await supabaseClient.from("profiles").insert([payload]);
      error = retry.error;
    }

    if (error) {
      showToast("Gagal menyimpan akun guru: " + error.message, "error");
      return;
    }
    state.modals.teacherModal.open = false;
    await fetchAllData(false);
    showToast("Akun guru berhasil disimpan.", "success");
  });

  document.getElementById("btn-cancel-delete-teacher")?.addEventListener("click", () => {
    state.modals.deleteTeacherModal.open = false;
    triggerRender();
  });

  document.getElementById("btn-confirm-delete-teacher")?.addEventListener("click", async () => {
    const obj = state.modals.deleteTeacherModal.teacherObj;
    const supabaseClient = getSupabaseClient();
    if (!obj || !supabaseClient) return;
    const { error } = await supabaseClient.from("profiles").delete().eq("id", obj.id);
    if (error) {
      showToast("Gagal menghapus akun guru: " + error.message, "error");
      return;
    }
    state.modals.deleteTeacherModal.open = false;
    await fetchAllData(false);
    showToast("Akun guru berhasil dihapus.", "success");
  });
}
