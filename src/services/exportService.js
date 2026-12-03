import { state } from "../state/store.js";
import { formatScoreNumber, formatIndonesianFullDate, showToast } from "../utils/formatters.js";
import { getResolvedPrintSignatureContext } from "./printIdentityService.js";

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function exportAttendanceExcel(mode, params) {
  if (!window.XLSX) {
    showToast("Library XLSX belum siap.", "error");
    return;
  }
  const kelas = params.kelas || "";
  const students = state.data.students.filter((s) => s.kelas === kelas);

  if (mode === "daily") {
    const tanggal = params.tanggal || "";
    const aoa = [
      [`DAFTAR HADIR HARIAN - ${state.settings.school.schoolName}`],
      [`Kelas: ${kelas} | Tanggal: ${formatIndonesianFullDate(tanggal)}`],
      [],
      ["No", "Nama Murid", "L/P", "Status", "Keterangan"]
    ];
    students.forEach((s, idx) => {
      const rec = state.data.attendance.find(
        (a) => String(a.student_id) === String(s.id) && String(a.tanggal || "").slice(0, 10) === tanggal
      );
      aoa.push([idx + 1, s.nama_lengkap, s.jenis_kelamin || "L", rec?.status || "-", rec?.keterangan || ""]);
    });
    const ws = window.XLSX.utils.aoa_to_sheet(aoa);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Absensi_Harian");
    window.XLSX.writeFile(wb, `Absensi_Harian_${kelas}_${tanggal}.xlsx`);
    return;
  }

  const start = params.startDate || "";
  const end = params.endDate || "";
  const aoa = [
    [`REKAPITULASI ABSENSI - ${state.settings.school.schoolName}`],
    [`Kelas: ${kelas} | Periode: ${formatIndonesianFullDate(start)} s.d. ${formatIndonesianFullDate(end)}`],
    [],
    ["No", "Nama Murid", "Hadir (H)", "Sakit (S)", "Izin (I)", "Alpa (A)"]
  ];
  students.forEach((s, idx) => {
    const recs = state.data.attendance.filter((a) => {
      if (String(a.student_id) !== String(s.id)) return false;
      const tgl = String(a.tanggal || "").slice(0, 10);
      if (start && tgl < start) return false;
      if (end && tgl > end) return false;
      return true;
    });
    const c = (code) => recs.filter((r) => String(r.status || "").toUpperCase() === code).length;
    aoa.push([idx + 1, s.nama_lengkap, c("H"), c("S"), c("I"), c("A")]);
  });
  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Rekap_Absensi");
  window.XLSX.writeFile(wb, `Rekap_Absensi_${kelas}.xlsx`);
}

export function exportQuestionsExcel(assessmentId) {
  if (!window.XLSX) return;
  const asm = state.data.assessments.find((a) => String(a.id) === String(assessmentId));
  const questions = state.data.questions
    .filter((q) => String(q.assessment_id) === String(assessmentId))
    .sort((a, b) => Number(a.urutan || 0) - Number(b.urutan || 0));

  const stripHtml = (html) => {
    const div = document.createElement("div");
    div.innerHTML = html || "";
    return div.textContent || div.innerText || "";
  };

  const aoa = [
    ["No", "Tipe", "Stimulus Bacaan", "Pertanyaan", "Opsi A", "Opsi B", "Opsi C", "Opsi D", "Kunci Jawaban", "Poin"]
  ];
  questions.forEach((q, idx) => {
    aoa.push([
      idx + 1,
      q.tipe || "PG",
      stripHtml(q.stimulus_bacaan),
      stripHtml(q.pertanyaan),
      q.opsi_a || "",
      q.opsi_b || "",
      q.opsi_c || "",
      q.opsi_d || "",
      q.kunci_jawaban || "",
      q.poin || 1
    ]);
  });

  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Bank_Soal");
  window.XLSX.writeFile(wb, `Bank_Soal_${(asm?.judul || "Asesmen").replace(/[^a-zA-Z0-9_-]/g, "_")}.xlsx`);
}

export function exportRekapExcel(kelas, assessmentId) {
  if (!window.XLSX) return;
  const asm = state.data.assessments.find((a) => String(a.id) === String(assessmentId));
  const kktp = Number(asm?.kktp || 75);
  const students = state.data.students.filter((s) => s.kelas === kelas);

  const aoa = [
    [`REKAPITULASI NILAI & KETUNTASAN KKTP - ${state.settings.school.schoolName}`],
    [`Asesmen: ${asm?.judul || "-"} | Mapel: ${asm?.mata_pelajaran || "-"} | Kelas: ${kelas} | KKTP: ${kktp}`],
    [],
    ["No", "Nama Murid", "L/P", "Nilai", "Status Ketuntasan"]
  ];

  students.forEach((s, idx) => {
    const ses = state.data.exam_sessions.find(
      (x) => String(x.assessment_id) === String(assessmentId) && String(x.student_id) === String(s.id)
    );
    const hasScore = ses && ses.status === "selesai";
    const nilai = hasScore ? Number(ses.skor || 0) : null;
    const status = !hasScore ? "Belum Ujian" : nilai >= kktp ? "Tuntas" : "Perlu Bimbingan";
    aoa.push([idx + 1, s.nama_lengkap, s.jenis_kelamin || "L", hasScore ? formatScoreNumber(nilai) : "-", status]);
  });

  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Rekap Nilai");
  window.XLSX.writeFile(wb, `Rekap_Nilai_${kelas}_${asm?.mata_pelajaran || "Asesmen"}.xlsx`);
}

export function exportTeacherAdminExcel(rows) {
  if (!window.XLSX) return;
  const aoa = [
    [`LAPORAN ADMINISTRASI GURU - ${state.settings.school.schoolName}`],
    [],
    ["No", "Judul Dokumen", "Jenis Dokumen", "Guru", "Mapel", "Kelas", "Semester", "Status", "Verifikasi Admin"]
  ];
  rows.forEach((r, idx) => {
    aoa.push([
      idx + 1,
      r.judul,
      r.jenis_dokumen,
      r.teacher_name,
      r.mata_pelajaran || "-",
      r.kelas || "-",
      r.semester || "-",
      r.status || "Draft",
      r.is_verified ? `Terverifikasi (${r.verified_by || "Admin"})` : "Belum"
    ]);
  });
  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Administrasi_Guru");
  window.XLSX.writeFile(wb, "Laporan_Administrasi_Guru_SAPA.xlsx");
}

export function exportTableToPdf({ title, subtitle, headers, rows, filename, orientation = "portrait" }) {
  const jsPdfNs = window.jspdf;
  if (!jsPdfNs || !jsPdfNs.jsPDF) {
    showToast("Library jsPDF belum termuat.", "error");
    return false;
  }
  const doc = new jsPdfNs.jsPDF({ orientation, unit: "mm", format: "a4" });
  const school = state.settings.school || {};
  const sig = getResolvedPrintSignatureContext();

  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text(school.govLine1 || "PEMERINTAH KOTA BANDA ACEH", doc.internal.pageSize.getWidth() / 2, 12, { align: "center" });
  doc.text(school.govLine2 || "DINAS PENDIDIKAN DAN KEBUDAYAAN", doc.internal.pageSize.getWidth() / 2, 17, { align: "center" });
  doc.setFontSize(13);
  doc.text(school.schoolName || "SD NEGERI 40 BANDA ACEH", doc.internal.pageSize.getWidth() / 2, 23, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(9);
  doc.text(school.schoolAddress || "", doc.internal.pageSize.getWidth() / 2, 28, { align: "center" });
  doc.setLineWidth(0.6);
  doc.line(14, 31, doc.internal.pageSize.getWidth() - 14, 31);

  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text(title, doc.internal.pageSize.getWidth() / 2, 38, { align: "center" });
  if (subtitle) {
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.text(subtitle, doc.internal.pageSize.getWidth() / 2, 43, { align: "center" });
  }

  if (typeof doc.autoTable === "function") {
    doc.autoTable({
      startY: subtitle ? 47 : 42,
      head: [headers],
      body: rows,
      styles: { font: "times", fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [11, 25, 44], textColor: 255, fontStyle: "bold" }
    });
  }

  const finalY = (doc.lastAutoTable?.finalY || 120) + 12;
  const pageH = doc.internal.pageSize.getHeight();
  const sigY = finalY + 25 > pageH ? 25 : finalY;
  if (finalY + 25 > pageH) doc.addPage();

  const rightX = doc.internal.pageSize.getWidth() - 75;
  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.text(sig.mengetahuiLabel, 20, sigY);
  doc.text(sig.jabatanKepsek, 20, sigY + 5);
  doc.setFont("times", "bold");
  doc.text(sig.namaKepsek || "______________________", 20, sigY + 22);
  doc.setFont("times", "normal");
  doc.text(`NIP. ${sig.nipKepsek || "-"}`, 20, sigY + 27);

  doc.text(`${sig.tempatCetak}, ${sig.tanggalFormatted}`, rightX, sigY);
  doc.text(sig.jabatanGuru, rightX, sigY + 5);
  doc.setFont("times", "bold");
  doc.text(sig.namaGuru || "______________________", rightX, sigY + 22);
  doc.setFont("times", "normal");
  doc.text(`NIP. ${sig.nipGuru || "-"}`, rightX, sigY + 27);

  doc.save(filename);
  return true;
}

export async function exportTableToDocx({ title, subtitle, headers, rows, filename }) {
  const docxNs = window.docx;
  if (!docxNs || !docxNs.Document || !docxNs.Packer) {
    showToast("Library DOCX belum termuat.", "error");
    return false;
  }
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } = docxNs;
  const school = state.settings.school || {};
  const sig = getResolvedPrintSignatureContext();

  const tableRows = [
    new TableRow({
      children: headers.map(
        (h) =>
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: String(h), bold: true, size: 20 })] })]
          })
      )
    }),
    ...rows.map(
      (row) =>
        new TableRow({
          children: row.map(
            (cell) =>
              new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: String(cell ?? ""), size: 20 })] })]
              })
          )
        })
    )
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: school.govLine1 || "", bold: true, size: 22 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: school.schoolName || "", bold: true, size: 26 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: school.schoolAddress || "", size: 18 })] }),
          new Paragraph({ text: "" }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: title, bold: true, size: 24 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: subtitle || "", size: 20 })] }),
          new Paragraph({ text: "" }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tableRows }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: `${sig.tempatCetak}, ${sig.tanggalFormatted}`, size: 20 })] }),
          new Paragraph({ children: [new TextRun({ text: `${sig.jabatanGuru}: ${sig.namaGuru} (NIP. ${sig.nipGuru || "-"})`, size: 20 })] }),
          new Paragraph({ children: [new TextRun({ text: `${sig.jabatanKepsek}: ${sig.namaKepsek} (NIP. ${sig.nipKepsek || "-"})`, size: 20 })] })
        ]
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, filename);
  return true;
}
