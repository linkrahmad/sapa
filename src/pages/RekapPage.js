import { state, triggerRender } from "../state/store.js";
import { escapeHtml, formatScoreNumber } from "../utils/formatters.js";
import { getAllowedClasses, getAllowedAssessmentsForStaff } from "../utils/permissions.js";
import { exportRekapExcel, exportTableToPdf, exportTableToDocx } from "../services/exportService.js";

export function renderRekapPage() {
  const allowedClasses = getAllowedClasses();
  const allowedAsms = getAllowedAssessmentsForStaff();

  if (!state.filters.rekapClass || !allowedClasses.includes(state.filters.rekapClass)) {
    state.filters.rekapClass = allowedClasses[0] || "";
  }
  if (!state.filters.rekapAssessmentId || !allowedAsms.some((a) => String(a.id) === String(state.filters.rekapAssessmentId))) {
    state.filters.rekapAssessmentId = allowedAsms[0]?.id || "";
  }

  const kelas = state.filters.rekapClass;
  const asmId = state.filters.rekapAssessmentId;
  const asm = allowedAsms.find((a) => String(a.id) === String(asmId));
  const kktp = Number(asm?.kktp || 75);
  const students = state.data.students.filter((s) => s.kelas === kelas);

  return `
    <div class="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-slate-900">Rekapitulasi Nilai &amp; Ketuntasan KKTP</h2>
          <p class="text-xs sm:text-sm text-slate-500">Bandingkan nilai murid terhadap KKTP (${kktp}) dan ekspor ke XLSX, PDF, DOCX, atau cetak.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="btn-export-rekap-excel" class="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
            <span>XLSX</span>
          </button>
          <button type="button" id="btn-export-rekap-pdf" class="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-text" class="w-4 h-4"></i>
            <span>PDF</span>
          </button>
          <button type="button" id="btn-export-rekap-docx" class="min-h-[40px] px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file" class="w-4 h-4"></i>
            <span>DOCX</span>
          </button>
          <button type="button" id="btn-preview-rekap-doc" class="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B192C] hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i>
            <span>Pratinjau &amp; Cetak</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Kelas</label>
          <select id="rekap-filter-class" class="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold">
            ${allowedClasses.map((c) => `<option value="${escapeHtml(c)}" ${kelas === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Paket Asesmen</label>
          <select id="rekap-filter-asm" class="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold">
            ${allowedAsms.map((a) => `<option value="${a.id}" ${String(asmId) === String(a.id) ? "selected" : ""}>${escapeHtml(a.mata_pelajaran)} — ${escapeHtml(a.judul)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="sapa-table-wrap">
        <table class="sapa-table">
          <thead>
            <tr>
              <th class="w-14 text-center">No</th>
              <th>Nama Murid</th>
              <th class="w-16 text-center">L/P</th>
              <th class="w-28 text-center">Nilai</th>
              <th class="w-24 text-center">KKTP</th>
              <th class="text-center">Status Ketuntasan</th>
            </tr>
          </thead>
          <tbody>
            ${
              students.length === 0
                ? `<tr><td colspan="6" class="py-8 text-center text-slate-400">Belum ada murid pada kelas ini.</td></tr>`
                : students
                    .map((s, idx) => {
                      const ses = state.data.exam_sessions.find(
                        (x) => String(x.assessment_id) === String(asmId) && String(x.student_id) === String(s.id)
                      );
                      const done = ses && ses.status === "selesai";
                      const val = done ? Number(ses.skor || 0) : null;
                      const status = !done ? "Belum Ujian" : val >= kktp ? "Tuntas" : "Perlu Bimbingan";
                      const badgeCls =
                        status === "Tuntas"
                          ? "bg-emerald-100 text-emerald-800"
                          : status === "Perlu Bimbingan"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-slate-100 text-slate-600";
                      return `
                        <tr>
                          <td class="text-center sapa-tabular">${idx + 1}</td>
                          <td class="font-semibold text-slate-900">${escapeHtml(s.nama_lengkap)}</td>
                          <td class="text-center">${escapeHtml(s.jenis_kelamin || "L")}</td>
                          <td class="text-center font-extrabold sapa-tabular">${done ? formatScoreNumber(val) : "-"}</td>
                          <td class="text-center sapa-tabular text-slate-500">${kktp}</td>
                          <td class="text-center">
                            <span class="sapa-badge-nowrap px-2.5 py-1 rounded-lg text-xs font-bold ${badgeCls}">${status}</span>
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

export function bindRekapEvents() {
  document.getElementById("rekap-filter-class")?.addEventListener("change", (e) => { state.filters.rekapClass = e.target.value; triggerRender(); });
  document.getElementById("rekap-filter-asm")?.addEventListener("change", (e) => { state.filters.rekapAssessmentId = e.target.value; triggerRender(); });

  const buildRows = () => {
    const kelas = state.filters.rekapClass;
    const asmId = state.filters.rekapAssessmentId;
    const asm = state.data.assessments.find((a) => String(a.id) === String(asmId));
    const kktp = Number(asm?.kktp || 75);
    const students = state.data.students.filter((s) => s.kelas === kelas);
    return {
      title: "REKAPITULASI NILAI & KETUNTASAN KKTP",
      subtitle: `Asesmen: ${asm?.judul || "-"} | Mapel: ${asm?.mata_pelajaran || "-"} | Kelas: ${kelas} | KKTP: ${kktp}`,
      headers: ["No", "Nama Murid", "L/P", "Nilai", "Status Ketuntasan"],
      rows: students.map((s, idx) => {
        const ses = state.data.exam_sessions.find(
          (x) => String(x.assessment_id) === String(asmId) && String(x.student_id) === String(s.id)
        );
        const done = ses && ses.status === "selesai";
        const val = done ? Number(ses.skor || 0) : null;
        const st = !done ? "Belum Ujian" : val >= kktp ? "Tuntas" : "Perlu Bimbingan";
        return [idx + 1, s.nama_lengkap, s.jenis_kelamin || "L", done ? formatScoreNumber(val) : "-", st];
      }),
      kelas,
      asm
    };
  };

  document.getElementById("btn-export-rekap-excel")?.addEventListener("click", () => {
    exportRekapExcel(state.filters.rekapClass, state.filters.rekapAssessmentId);
  });

  document.getElementById("btn-export-rekap-pdf")?.addEventListener("click", () => {
    const d = buildRows();
    exportTableToPdf({ ...d, filename: `Rekap_Nilai_${d.kelas}.pdf` });
  });

  document.getElementById("btn-export-rekap-docx")?.addEventListener("click", () => {
    const d = buildRows();
    exportTableToDocx({ ...d, filename: `Rekap_Nilai_${d.kelas}.docx` });
  });

  document.getElementById("btn-preview-rekap-doc")?.addEventListener("click", () => {
    state.previewModal = {
      ...state.previewModal,
      open: true,
      type: "rekap",
      params: { kelas: state.filters.rekapClass, assessmentId: state.filters.rekapAssessmentId }
    };
    triggerRender();
  });
}
