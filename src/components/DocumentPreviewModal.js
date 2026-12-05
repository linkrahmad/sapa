import { state, triggerRender } from "../state/store.js";
import { escapeHtml, formatIndonesianFullDate, formatScoreNumber, showToast } from "../utils/formatters.js";
import { getResolvedPrintSignatureContext } from "../services/printIdentityService.js";
import { exportTableToPdf, exportTableToDocx, exportSasRekapPdf, exportSasRekapDocx, exportStudentReportPdf, exportStudentReportDocx } from "../services/exportService.js";
import { computeSasRekapData } from "../utils/sasRekap.js";
import { computeStudentReportData } from "../utils/reportCard.js";

function buildOfficialKopHtml() {
  const s = state.settings.school || {};
  return `
    <div style="text-align:center; border-bottom: 3px double #0f172a; padding-bottom: 8px; margin-bottom: 14px;">
      <div style="font-size:11pt; font-weight:bold; text-transform:uppercase;">${escapeHtml(s.govLine1 || "PEMERINTAH KOTA BANDA ACEH")}</div>
      <div style="font-size:11pt; font-weight:bold; text-transform:uppercase;">${escapeHtml(s.govLine2 || "DINAS PENDIDIKAN DAN KEBUDAYAAN")}</div>
      <div style="font-size:14pt; font-weight:bold; text-transform:uppercase; margin-top:2px;">${escapeHtml(s.schoolName || "SD NEGERI 40 BANDA ACEH")}</div>
      <div style="font-size:9pt; margin-top:2px;">${escapeHtml(s.schoolAddress || "")}</div>
    </div>
  `;
}

function buildOfficialSignatureHtml(fallbackKelas = "") {
  const sig = getResolvedPrintSignatureContext(state.previewModal.type, state.previewModal.params, fallbackKelas);
  return `
    <div class="doc-signature-block" style="display:flex; justify-content:space-between; margin-top:28px; font-size:10.5pt;">
      <div style="width:45%;">
        <div>${escapeHtml(sig.mengetahuiLabel)}</div>
        <div>${escapeHtml(sig.jabatanKepsek)}</div>
        <div style="height:56px;"></div>
        <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(sig.namaKepsek || "______________________")}</div>
        <div>NIP. ${escapeHtml(sig.nipKepsek || "-")}</div>
      </div>
      <div style="width:45%;">
        <div>${escapeHtml(sig.tempatCetak)}, ${escapeHtml(sig.tanggalFormatted)}</div>
        <div>${escapeHtml(sig.jabatanGuru)}</div>
        <div style="height:56px;"></div>
        <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(sig.namaGuru || "______________________")}</div>
        <div>NIP. ${escapeHtml(sig.nipGuru || "-")}</div>
      </div>
    </div>
  `;
}

function extractTabularDataForPreview() {
  const pm = state.previewModal;
  const params = pm.params || {};

  if (pm.type === "daily_attendance") {
    const kelas = params.kelas || "";
    const tanggal = params.tanggal || "";
    const students = state.data.students.filter((s) => s.kelas === kelas);
    return {
      title: "DAFTAR HADIR HARIAN MURID",
      subtitle: `Kelas: ${kelas} | Tanggal: ${formatIndonesianFullDate(tanggal)}`,
      headers: ["No", "Nama Murid", "L/P", "Status", "Keterangan"],
      rows: students.map((s, idx) => {
        const rec = state.data.attendance.find(
          (a) => String(a.student_id) === String(s.id) && String(a.tanggal || "").slice(0, 10) === tanggal
        );
        return [idx + 1, s.nama_lengkap, s.jenis_kelamin || "L", rec?.status || "-", rec?.keterangan || "-"];
      }),
      kelas
    };
  }

  if (pm.type === "rekap_attendance") {
    const kelas = params.kelas || "";
    const start = params.startDate || "";
    const end = params.endDate || "";
    const students = state.data.students.filter((s) => s.kelas === kelas);
    return {
      title: "REKAPITULASI KEHADIRAN MURID",
      subtitle: `Kelas: ${kelas} | Periode: ${formatIndonesianFullDate(start)} s.d. ${formatIndonesianFullDate(end)}`,
      headers: ["No", "Nama Murid", "Hadir (H)", "Sakit (S)", "Izin (I)", "Alpa (A)"],
      rows: students.map((s, idx) => {
        const recs = state.data.attendance.filter((a) => {
          if (String(a.student_id) !== String(s.id)) return false;
          const tgl = String(a.tanggal || "").slice(0, 10);
          if (start && tgl < start) return false;
          if (end && tgl > end) return false;
          return true;
        });
        const c = (code) => recs.filter((r) => String(r.status || "").toUpperCase() === code).length;
        return [idx + 1, s.nama_lengkap, c("H"), c("S"), c("I"), c("A")];
      }),
      kelas
    };
  }

  if (pm.type === "rekap") {
    const kelas = params.kelas || "";
    const asmId = params.assessmentId || "";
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
      kelas
    };
  }

  if (pm.type === "teacher_admin") {
    const rows = params.rows || [];
    return {
      title: "LAPORAN ADMINISTRASI GURU",
      subtitle: `Total Dokumen: ${rows.length}`,
      headers: ["No", "Judul Dokumen", "Jenis", "Guru", "Mapel", "Kelas", "Status"],
      rows: rows.map((r, idx) => [
        idx + 1,
        r.judul,
        r.jenis_dokumen,
        r.teacher_name,
        r.mata_pelajaran || "-",
        r.kelas || "-",
        r.status || "Draft"
      ]),
      kelas: ""
    };
  }

  return null;
}

export function buildDocumentPreviewSheetHtml() {
  const pm = state.previewModal;
  const sizeCls = `${pm.paperSize || "a4"}-${pm.orientation || "portrait"}`;
  const params = pm.params || {};

  if (pm.type === "cards") {
    const clsFilter = params.kelas && params.kelas !== "ALL" ? params.kelas : null;
    const students = state.data.students.filter((s) => !clsFilter || s.kelas === clsFilter);
    return `
      <div class="doc-paper-sheet ${sizeCls}">
        ${buildOfficialKopHtml()}
        <div style="text-align:center; font-weight:bold; font-size:12pt; margin-bottom:14px;">KARTU PESERTA ASESMEN BERBASIS KOMPUTER</div>
        <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:12px;">
          ${students
            .map(
              (s) => `
            <div class="doc-question-item" style="border:1.5px solid #0f172a; padding:10px; border-radius:6px; font-size:9.5pt;">
              <div style="font-weight:bold; border-bottom:1px solid #cbd5e1; padding-bottom:4px; margin-bottom:6px; text-align:center;">
                KARTU PESERTA SAPA — ${escapeHtml(state.settings.school.schoolName)}
              </div>
              <table style="width:100%; font-size:9.5pt;">
                <tr><td style="width:70px;">Nama</td><td>: <strong>${escapeHtml(s.nama_lengkap)}</strong></td></tr>
                <tr><td>Kelas</td><td>: ${escapeHtml(s.kelas)}</td></tr>
                <tr><td>L/P</td><td>: ${escapeHtml(s.jenis_kelamin || "L")}</td></tr>
                <tr><td>TOKEN</td><td>: <strong style="font-family:monospace; font-size:11pt; letter-spacing:1px;">${escapeHtml(s.token || s.access_code || "-")}</strong></td></tr>
              </table>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  if (pm.type === "questions") {
    const asm = state.data.assessments.find((a) => String(a.id) === String(params.assessmentId));
    const questions = state.data.questions
      .filter((q) => String(q.assessment_id) === String(params.assessmentId))
      .sort((a, b) => Number(a.urutan || 0) - Number(b.urutan || 0));
    const showKeys = pm.questionPrintMode === "with_key";

    return `
      <div class="doc-paper-sheet ${sizeCls}">
        ${buildOfficialKopHtml()}
        <div style="text-align:center; font-weight:bold; font-size:12pt;">NASKAH SOAL ${escapeHtml(asm?.jenis_sumatif || "ASESMEN")}</div>
        <div style="text-align:center; font-size:10pt; margin-bottom:14px;">
          ${escapeHtml(asm?.mata_pelajaran || "")} &bull; ${escapeHtml(asm?.judul || "")} &bull; Kelas ${escapeHtml(asm?.kelas_target || "")}
        </div>
        <div style="space-y:10px; font-size:10.5pt;">
          ${questions
            .map(
              (q, idx) => `
            <div class="doc-question-item" style="margin-bottom:12px;">
              ${q.stimulus_bacaan ? `<div style="padding:6px 8px; border:1px solid #cbd5e1; margin-bottom:4px; font-size:9.5pt;">${q.stimulus_bacaan}</div>` : ""}
              <div><strong>${idx + 1}.</strong> ${q.pertanyaan || ""}</div>
              ${q.gambar_url ? `<img src="${escapeHtml(q.gambar_url)}" style="max-height:130px; margin:4px 0;" />` : ""}
              ${
                q.tipe === "PG" || q.tipe === "PGK"
                  ? `<div style="padding-left:18px; margin-top:4px;">
                      ${["A", "B", "C", "D"]
                        .map((o) => {
                          const t = q[`opsi_${o.toLowerCase()}`];
                          return t ? `<div><strong>${o}.</strong> ${escapeHtml(t)}</div>` : "";
                        })
                        .join("")}
                    </div>`
                  : ""
              }
              ${showKeys ? `<div style="font-size:9pt; font-weight:bold; margin-top:2px;">Kunci: ${escapeHtml(q.kunci_jawaban || "-")}</div>` : ""}
            </div>`
            )
            .join("")}
        </div>
        ${buildOfficialSignatureHtml()}
      </div>
    `;
  }

  if (pm.type === "student_report") {
    const report = computeStudentReportData(params);
    const { tahunPelajaran, semester, kelas, mapel, slmAsms, rows, columnAverages } = report;
    const slmCount = Math.max(1, slmAsms.length);
    const semTitle = semester.toLowerCase().includes("genap") ? "SEMESTER GENAP" : "SEMESTER GANJIL";
    return `
      <div class="doc-paper-sheet ${sizeCls}">
        <div style="text-align:center; font-weight:bold; font-size:12pt;">LAPORAN HASIL BELAJAR MURID</div>
        <div style="text-align:center; font-weight:bold; font-size:10.5pt;">${semTitle}</div>
        <div style="text-align:center; font-weight:bold; font-size:10.5pt; margin-bottom:10px;">TAHUN PELAJARAN ${escapeHtml(tahunPelajaran)}</div>
        <div style="font-size:9.5pt; margin-bottom:10px; line-height:1.5;">
          <div><strong>NAMA SEKOLAH</strong> : ${escapeHtml(state.settings.school.schoolName)}</div>
          <div><strong>MATA PELAJARAN</strong> : ${escapeHtml(mapel)}</div>
          <div><strong>KELAS</strong> : ${escapeHtml(kelas)}</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:8pt;">
          <thead>
            <tr>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">NO</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:left;">NAMA MURID</th>
              <th colspan="${slmCount}" style="border:1px solid #0f172a; padding:4px; text-align:center; background:#FCD5B4;">SUMATIF LINGKUP MATERI</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center; background:#FCD5B4;">RATA-RATA SUMATIF LINGKUP MATERI</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">SUMATIF TENGAH SEMESTER</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center; background:#D8E4BC;">SUMATIF AKHIR SEMESTER</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">NILAI RAPOR</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center; background:#D9EDF7;">NILAI GURU</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">NILAI AKHIR</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">TAHAPAN CAPAIAN PEMBELAJARAN</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">RANK</th>
            </tr>
            <tr>
              ${(slmAsms.length > 0 ? slmAsms : [{}]).map((_, i) => `<th style="border:1px solid #0f172a; padding:4px; text-align:center;">SUMATIF ${i + 1}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${r.no}.</td>
                <td style="border:1px solid #0f172a; padding:4px; white-space:nowrap;">${escapeHtml(r.namaLengkap)}</td>
                ${(slmAsms.length > 0 ? r.slmScores : [null]).map((v) => `<td style="border:1px solid #0f172a; padding:4px; text-align:center;">${v !== null ? escapeHtml(formatScoreNumber(v)) : "-"}</td>`).join("")}
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(r.rataSlmDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(r.stsDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(r.sasDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(r.raporDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(r.guruDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(r.akhirDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(r.capaian)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${r.rank !== null ? r.rank : "-"}</td>
              </tr>`
              )
              .join("")}
            <tr style="background:#f1f5f9; font-weight:bold;">
              <td colspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">Rata-rata</td>
              ${(slmAsms.length > 0 ? columnAverages.slm : [null]).map((v) => `<td style="border:1px solid #0f172a; padding:4px; text-align:center;">${v !== null ? escapeHtml(formatScoreNumber(v)) : "-"}</td>`).join("")}
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.rataSlm !== null ? escapeHtml(formatScoreNumber(columnAverages.rataSlm)) : "-"}</td>
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.nilaiSts !== null ? escapeHtml(formatScoreNumber(columnAverages.nilaiSts)) : "-"}</td>
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.nilaiSas !== null ? escapeHtml(formatScoreNumber(columnAverages.nilaiSas)) : "-"}</td>
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.nilaiRapor !== null ? escapeHtml(formatScoreNumber(columnAverages.nilaiRapor)) : "-"}</td>
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.nilaiGuru !== null ? escapeHtml(formatScoreNumber(columnAverages.nilaiGuru)) : "-"}</td>
              <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${columnAverages.nilaiAkhir !== null ? escapeHtml(formatScoreNumber(columnAverages.nilaiAkhir)) : "-"}</td>
              <td colspan="2" style="border:1px solid #0f172a; padding:4px;"></td>
            </tr>
          </tbody>
        </table>
        ${buildOfficialSignatureHtml(kelas)}
      </div>
    `;
  }

  if (pm.type === "sas_rekap") {
    const sasData = computeSasRekapData(params);
    const { kelas, semester, tahunPelajaran, kktpConfig, subjectCols, rows } = sasData;
    const subCount = Math.max(1, subjectCols.length);
    return `
      <div class="doc-paper-sheet ${sizeCls}">
        ${buildOfficialKopHtml()}
        <div style="text-align:center; font-weight:bold; font-size:12pt; margin-bottom:8px;">LAPORAN HASIL SUMATIF AKHIR SEMESTER</div>
        <table style="font-size:9.5pt; margin-bottom:8px; width:100%;">
          <tr>
            <td style="width:140px; font-weight:bold;">KELAS</td><td style="width:220px;">: ${escapeHtml(kelas)}</td>
            <td style="text-align:right; font-size:8.5pt;">KKTP: <strong>${kktpConfig.kktp}</strong> (BI: ${kktpConfig.butuhMin}-${kktpConfig.butuhMax}, B: ${kktpConfig.berkMin}-${kktpConfig.berkMax}, L: ${kktpConfig.layakMin}-${kktpConfig.layakMax}, M: ${kktpConfig.mahirMin}-${kktpConfig.mahirMax})</td>
          </tr>
          <tr><td style="font-weight:bold;">SEMESTER</td><td colspan="2">: ${escapeHtml(semester)}</td></tr>
          <tr><td style="font-weight:bold;">TAHUN PELAJARAN</td><td colspan="2">: ${escapeHtml(tahunPelajaran)}</td></tr>
        </table>
        <table style="width:100%; border-collapse:collapse; font-size:8.5pt;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center; width:28px;">NO</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:left;">NAMA MURID</th>
              <th colspan="${subCount}" style="border:1px solid #0f172a; padding:4px; text-align:center;">MATA PELAJARAN</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">JUMLAH</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">RATA-RATA</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center;">TAHAPAN CAPAIAN PEMBELAJARAN</th>
              <th rowspan="2" style="border:1px solid #0f172a; padding:4px; text-align:center; width:38px;">RANK</th>
            </tr>
            <tr style="background:#f8fafc;">
              ${(subjectCols.length > 0 ? subjectCols : [{ code: "-" }]).map((c) => `<th style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(c.code)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${r.no}</td>
                <td style="border:1px solid #0f172a; padding:4px; white-space:nowrap;">${escapeHtml(r.namaLengkap)}</td>
                ${(subjectCols.length > 0 ? subjectCols : [{ name: "" }])
                  .map((c) => `<td style="border:1px solid #0f172a; padding:4px; text-align:center;">${r.scores[c.name] !== null && r.scores[c.name] !== undefined ? escapeHtml(formatScoreNumber(r.scores[c.name])) : "-"}</td>`)
                  .join("")}
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(r.jumlahDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(r.rataRataDisplay)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center;">${escapeHtml(r.capaian)}</td>
                <td style="border:1px solid #0f172a; padding:4px; text-align:center; font-weight:bold;">${r.rank !== null ? r.rank : "-"}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div style="margin-top:10px; font-size:8.5pt;">
          <strong>Keterangan Mapel:</strong>
          <div style="display:flex; flex-wrap:wrap; gap:6px 18px; margin-top:3px;">
            ${subjectCols.map((c) => `<span><strong>${escapeHtml(c.code)}</strong> : ${escapeHtml(c.full)}</span>`).join("")}
          </div>
        </div>
        ${buildOfficialSignatureHtml(kelas)}
      </div>
    `;
  }

  const tab = extractTabularDataForPreview();
  if (!tab) return `<div class="doc-paper-sheet ${sizeCls}">Dokumen tidak tersedia.</div>`;

  return `
    <div class="doc-paper-sheet ${sizeCls}">
      ${buildOfficialKopHtml()}
      <div style="text-align:center; font-weight:bold; font-size:12pt;">${escapeHtml(tab.title)}</div>
      <div style="text-align:center; font-size:10pt; margin-bottom:14px;">${escapeHtml(tab.subtitle)}</div>
      <table style="width:100%; border-collapse:collapse; font-size:10pt;">
        <thead>
          <tr>
            ${tab.headers.map((h) => `<th style="border:1px solid #0f172a; padding:6px; background:#f1f5f9;">${escapeHtml(h)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${tab.rows
            .map(
              (r) => `
            <tr>
              ${r.map((c) => `<td style="border:1px solid #0f172a; padding:5px 6px;">${escapeHtml(c)}</td>`).join("")}
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
      ${buildOfficialSignatureHtml(tab.kelas)}
    </div>
  `;
}

export function renderDocumentPreviewModal() {
  if (!state.previewModal?.open) return "";
  const pm = state.previewModal;
  return `
    <div class="fixed inset-0 z-[100030] bg-slate-950/80 backdrop-blur-xs flex flex-col">
      <div class="bg-[#0B192C] text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-blue-900/50">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-sm font-extrabold">Pratinjau &amp; Ekspor Dokumen Resmi</span>
          <select id="sel-preview-paper" class="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white">
            <option value="a4" class="text-slate-900" ${pm.paperSize === "a4" ? "selected" : ""}>Kertas A4</option>
            <option value="f4" class="text-slate-900" ${pm.paperSize === "f4" ? "selected" : ""}>Kertas F4</option>
          </select>
          <select id="sel-preview-orient" class="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white">
            <option value="portrait" class="text-slate-900" ${pm.orientation === "portrait" ? "selected" : ""}>Portrait</option>
            <option value="landscape" class="text-slate-900" ${pm.orientation === "landscape" ? "selected" : ""}>Landscape</option>
          </select>
          ${
            pm.type === "questions"
              ? `<select id="sel-preview-qmode" class="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white">
                  <option value="soal_only" class="text-slate-900" ${pm.questionPrintMode === "soal_only" ? "selected" : ""}>Tanpa Kunci</option>
                  <option value="with_key" class="text-slate-900" ${pm.questionPrintMode === "with_key" ? "selected" : ""}>Dengan Kunci</option>
                </select>`
              : ""
          }
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="btn-preview-export-word" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">Unduh DOCX</button>
          <button type="button" id="btn-preview-export-pdf" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Unduh PDF</button>
          <button type="button" id="btn-preview-print-now" class="px-4 py-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold">Cetak</button>
          <button type="button" id="btn-close-preview-modal" class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white text-xs font-bold">Tutup</button>
        </div>
      </div>
      <div class="flex-1 overflow-auto p-4 sm:p-8 bg-slate-700/60">
        ${buildDocumentPreviewSheetHtml()}
      </div>
    </div>
  `;
}

export function bindDocumentPreviewEvents() {
  if (!state.previewModal?.open) return;

  document.getElementById("sel-preview-paper")?.addEventListener("change", (e) => {
    state.previewModal.paperSize = e.target.value;
    triggerRender();
  });
  document.getElementById("sel-preview-orient")?.addEventListener("change", (e) => {
    state.previewModal.orientation = e.target.value;
    triggerRender();
  });
  document.getElementById("sel-preview-qmode")?.addEventListener("change", (e) => {
    state.previewModal.questionPrintMode = e.target.value;
    triggerRender();
  });
  document.getElementById("btn-close-preview-modal")?.addEventListener("click", () => {
    state.previewModal.open = false;
    triggerRender();
  });

  document.getElementById("btn-preview-print-now")?.addEventListener("click", () => {
    const printArea = document.getElementById("sapa-print-area");
    if (!printArea) return;
    printArea.innerHTML = buildDocumentPreviewSheetHtml();
    setTimeout(() => window.print(), 120);
  });

  document.getElementById("btn-preview-export-pdf")?.addEventListener("click", () => {
    if (state.previewModal.type === "student_report") {
      if (exportStudentReportPdf(computeStudentReportData(state.previewModal.params || {}))) return;
    }
    if (state.previewModal.type === "sas_rekap") {
      const sasData = computeSasRekapData(state.previewModal.params || {});
      if (exportSasRekapPdf(sasData)) return;
    }
    const tab = extractTabularDataForPreview();
    if (tab) {
      const ok = exportTableToPdf({
        title: tab.title,
        subtitle: tab.subtitle,
        headers: tab.headers,
        rows: tab.rows,
        filename: `Dokumen_SAPA_${state.previewModal.type}.pdf`,
        orientation: state.previewModal.orientation || "portrait"
      });
      if (ok) return;
    }
    const printArea = document.getElementById("sapa-print-area");
    if (!printArea) return;
    printArea.innerHTML = buildDocumentPreviewSheetHtml();
    showToast("Pilih 'Save as PDF' pada jendela cetak.", "info");
    setTimeout(() => window.print(), 150);
  });

  document.getElementById("btn-preview-export-word")?.addEventListener("click", async () => {
    if (state.previewModal.type === "student_report" && window.docx) {
      if (await exportStudentReportDocx(computeStudentReportData(state.previewModal.params || {}))) return;
    }
    if (state.previewModal.type === "sas_rekap" && window.docx) {
      const sasData = computeSasRekapData(state.previewModal.params || {});
      if (await exportSasRekapDocx(sasData)) return;
    }
    const tab = extractTabularDataForPreview();
    if (tab && window.docx) {
      const ok = await exportTableToDocx({
        title: tab.title,
        subtitle: tab.subtitle,
        headers: tab.headers,
        rows: tab.rows,
        filename: `Dokumen_SAPA_${state.previewModal.type}.docx`
      });
      if (ok) return;
    }
    const content = buildDocumentPreviewSheetHtml();
    const docHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Dokumen SAPA</title></head><body style="font-family: 'Times New Roman', serif;">${content}</body></html>`;
    const blob = new Blob(["\ufeff", docHtml], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Dokumen_SAPA_${state.previewModal.type}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  });
}
