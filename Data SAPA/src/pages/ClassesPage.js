import { getSupabaseClient } from "../lib/supabase.js";
import { state, triggerRender } from "../state/store.js";
import { escapeHtml, showToast } from "../utils/formatters.js";
import { fetchAllData } from "../services/dataService.js";

export function renderClassesPage() {
  const schoolName = state.settings.school?.schoolName || "SD NEGERI 40 BANDA ACEH";
  return `
    <div class="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">Manajemen Rombongan Belajar / Kelas</h2>
          <p class="text-xs sm:text-sm text-slate-500">Kelola daftar kelas aktif di ${escapeHtml(schoolName)}.</p>
        </div>
        <button type="button" id="btn-open-add-class" class="min-h-[42px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-xs">
          <i data-lucide="plus" class="w-4 h-4"></i>
          <span>Tambah Kelas</span>
        </button>
      </div>

      <div class="sapa-table-wrap">
        <table class="sapa-table">
          <thead>
            <tr>
              <th class="w-16 text-center">No</th>
              <th>Nama Kelas</th>
              <th class="text-center">Jumlah Murid</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${
              state.data.classes.length === 0
                ? `<tr><td colspan="4" class="py-8 text-center text-slate-400">Belum ada data kelas.</td></tr>`
                : state.data.classes
                    .map((c, idx) => {
                      const count = state.data.students.filter((s) => s.kelas === c.nama_kelas).length;
                      return `
                        <tr>
                          <td class="text-center sapa-tabular">${idx + 1}</td>
                          <td class="font-bold text-slate-900">${escapeHtml(c.nama_kelas)}</td>
                          <td class="text-center sapa-tabular">${count} Murid</td>
                          <td class="text-right space-x-1.5 whitespace-nowrap">
                            <button type="button" data-edit-class="${c.id}" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Edit</button>
                            <button type="button" data-delete-class="${c.id}" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-semibold">Hapus</button>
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

export function renderClassModals() {
  let html = "";
  if (state.modals.classModal?.open) {
    const cm = state.modals.classModal;
    html += `
      <div class="fixed inset-0 z-[100020] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <form id="form-save-class" class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
          <h3 class="text-base font-extrabold text-[#0B192C]">${cm.editId ? "Edit Data Kelas" : "Tambah Kelas Baru"}</h3>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Nama Kelas</label>
            <input type="text" id="input-class-name" required value="${escapeHtml(cm.namaKelas)}" placeholder="Contoh: Kelas 5A"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#2563EB]" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="btn-cancel-class" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold">Simpan</button>
          </div>
        </form>
      </div>
    `;
  }

  if (state.modals.deleteClassModal?.open && state.modals.deleteClassModal.classObj) {
    const obj = state.modals.deleteClassModal.classObj;
    html += `
      <div class="fixed inset-0 z-[100020] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-slate-200">
          <h3 class="text-base font-extrabold text-rose-700">Hapus Kelas?</h3>
          <p class="text-xs sm:text-sm text-slate-600">Anda yakin ingin menghapus kelas <strong>${escapeHtml(obj.nama_kelas)}</strong>?</p>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="btn-cancel-delete-class" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Batal</button>
            <button type="button" id="btn-confirm-delete-class" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">Ya, Hapus</button>
          </div>
        </div>
      </div>
    `;
  }
  return html;
}

export function bindClassesEvents() {
  document.getElementById("btn-open-add-class")?.addEventListener("click", () => {
    state.modals.classModal = { open: true, editId: null, namaKelas: "" };
    triggerRender();
  });

  document.querySelectorAll("[data-edit-class]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cls = state.data.classes.find((c) => String(c.id) === String(btn.getAttribute("data-edit-class")));
      if (cls) {
        state.modals.classModal = { open: true, editId: cls.id, namaKelas: cls.nama_kelas || "" };
        triggerRender();
      }
    });
  });

  document.querySelectorAll("[data-delete-class]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cls = state.data.classes.find((c) => String(c.id) === String(btn.getAttribute("data-delete-class")));
      if (cls) {
        state.modals.deleteClassModal = { open: true, classObj: cls };
        triggerRender();
      }
    });
  });

  document.getElementById("btn-cancel-class")?.addEventListener("click", () => {
    state.modals.classModal.open = false;
    triggerRender();
  });

  document.getElementById("form-save-class")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nama = document.getElementById("input-class-name")?.value.trim();
    const supabaseClient = getSupabaseClient();
    if (!nama || !supabaseClient) return;

    const editId = state.modals.classModal.editId;
    const duplicate = state.data.classes.find(
      (c) => String(c.nama_kelas || "").trim().toLowerCase() === nama.toLowerCase() && String(c.id) !== String(editId || "")
    );
    if (duplicate) {
      showToast(`Kelas "${nama}" sudah terdaftar.`, "warning");
      return;
    }

    const { error } = editId
      ? await supabaseClient.from("classes").update({ nama_kelas: nama }).eq("id", editId)
      : await supabaseClient.from("classes").insert([{ nama_kelas: nama }]);

    if (error) {
      showToast("Gagal menyimpan kelas: " + error.message, "error");
      return;
    }
    state.modals.classModal.open = false;
    await fetchAllData(false);
    showToast("Data kelas berhasil disimpan.", "success");
  });

  document.getElementById("btn-cancel-delete-class")?.addEventListener("click", () => {
    state.modals.deleteClassModal.open = false;
    triggerRender();
  });

  document.getElementById("btn-confirm-delete-class")?.addEventListener("click", async () => {
    const obj = state.modals.deleteClassModal.classObj;
    const supabaseClient = getSupabaseClient();
    if (!obj || !supabaseClient) return;
    const { error } = await supabaseClient.from("classes").delete().eq("id", obj.id);
    if (error) {
      showToast("Gagal menghapus kelas: " + error.message, "error");
      return;
    }
    state.modals.deleteClassModal.open = false;
    await fetchAllData(false);
    showToast("Kelas berhasil dihapus.", "success");
  });
}
