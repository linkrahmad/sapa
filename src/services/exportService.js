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

function colIndexToLetter(idx) {
  let s = "";
  let n = idx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function exportSasRekapExcel(sasData) {
  if (!window.XLSX) {
    showToast("Library XLSX belum siap.", "error");
    return false;
  }
  const { kelas, semester, tahunPelajaran, kktpConfig, subjectCols, rows } = sasData;
  const school = state.settings.school || {};
  const subCount = Math.max(1, subjectCols.length);

  const aoa = [
    ["REKAP NILAI SUMATIF AKHIR SEMESTER"],
    [school.schoolName || "SD NEGERI 40 BANDA ACEH"],
    [`KELAS : ${kelas}`],
    [`SEMESTER : ${semester}`],
    [`TAHUN PELAJARAN : ${tahunPelajaran}`],
    [`KKTP : ${kktpConfig.kktp} (Butuh Intervensi: ${kktpConfig.butuhMin}-${kktpConfig.butuhMax} | Berkembang: ${kktpConfig.berkMin}-${kktpConfig.berkMax} | Layak: ${kktpConfig.layakMin}-${kktpConfig.layakMax} | Mahir: ${kktpConfig.mahirMin}-${kktpConfig.mahirMax})`],
    [],
    [
      "NO",
      "NAMA MURID",
      "MATA PELAJARAN",
      ...Array(Math.max(0, subCount - 1)).fill(""),
      "JUMLAH",
      "RATA-RATA",
      "TAHAPAN CAPAIAN PEMBELAJARAN",
      "RANK"
    ],
    [
      "",
      "",
      ...(subjectCols.length > 0 ? subjectCols.map((c) => c.code) : ["-"]),
      "",
      "",
      "",
      ""
    ]
  ];

  const headerRow1Idx = 7;
  const headerRow2Idx = 8;
  const dataStartRowNum = 10; // 1-based Excel row

  rows.forEach((r, idx) => {
    const excelRow = dataStartRowNum + idx;
    const firstSubCol = colIndexToLetter(2);
    const lastSubCol = colIndexToLetter(2 + subCount - 1);
    const subValues =
      subjectCols.length > 0
        ? subjectCols.map((c) => (r.scores[c.name] !== null && r.scores[c.name] !== undefined ? r.scores[c.name] : ""))
        : [""];

    aoa.push([
      r.no,
      r.namaLengkap,
      ...subValues,
      { t: "n", f: `IF(COUNT(${firstSubCol}${excelRow}:${lastSubCol}${excelRow})=0,"-",SUM(${firstSubCol}${excelRow}:${lastSubCol}${excelRow}))` },
      { t: "n", f: `IF(COUNT(${firstSubCol}${excelRow}:${lastSubCol}${excelRow})=0,"-",ROUND(AVERAGE(${firstSubCol}${excelRow}:${lastSubCol}${excelRow}),2))` },
      r.capaian,
      r.rank !== null ? r.rank : "-"
    ]);
  });

  aoa.push([]);
  aoa.push(["Keterangan Mapel:"]);
  subjectCols.forEach((c) => {
    aoa.push([`${c.code} : ${c.full}`]);
  });

  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  const totalCols = 2 + subCount + 4;
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
    { s: { r: headerRow1Idx, c: 0 }, e: { r: headerRow2Idx, c: 0 } },
    { s: { r: headerRow1Idx, c: 1 }, e: { r: headerRow2Idx, c: 1 } },
    { s: { r: headerRow1Idx, c: 2 }, e: { r: headerRow1Idx, c: 2 + subCount - 1 } },
    { s: { r: headerRow1Idx, c: 2 + subCount }, e: { r: headerRow2Idx, c: 2 + subCount } },
    { s: { r: headerRow1Idx, c: 3 + subCount }, e: { r: headerRow2Idx, c: 3 + subCount } },
    { s: { r: headerRow1Idx, c: 4 + subCount }, e: { r: headerRow2Idx, c: 4 + subCount } },
    { s: { r: headerRow1Idx, c: 5 + subCount }, e: { r: headerRow2Idx, c: 5 + subCount } }
  ];

  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, "Rekap SAS");
  window.XLSX.writeFile(wb, `Rekap_Nilai_SAS_${kelas}_${semester.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`);
  return true;
}

export function exportSasRekapPdf(sasData) {
  const jsPdfNs = window.jspdf;
  if (!jsPdfNs || !jsPdfNs.jsPDF) {
    showToast("Library jsPDF belum termuat.", "error");
    return false;
  }
  const { kelas, semester, tahunPelajaran, kktpConfig, subjectCols, rows } = sasData;
  const doc = new jsPdfNs.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const school = state.settings.school || {};
  const sig = getResolvedPrintSignatureContext("sas_rekap", { kelas }, kelas);
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFont("times", "bold");
  doc.setFontSize(12);
  doc.text("REKAP NILAI SUMATIF AKHIR SEMESTER", pageW / 2, 13, { align: "center" });
  doc.setFontSize(10);
  doc.text(school.schoolName || "SD NEGERI 40 BANDA ACEH", pageW / 2, 18, { align: "center" });

  doc.setFont("times", "normal");
  doc.setFontSize(9.5);
  doc.text(`KELAS : ${kelas}`, 14, 25);
  doc.text(`SEMESTER : ${semester}`, 14, 30);
  doc.text(`TAHUN PELAJARAN : ${tahunPelajaran}`, 14, 35);
  doc.text(`KKTP Kelas: ${kktpConfig.kktp} (BI: ${kktpConfig.butuhMin}-${kktpConfig.butuhMax}, B: ${kktpConfig.berkMin}-${kktpConfig.berkMax}, L: ${kktpConfig.layakMin}-${kktpConfig.layakMax}, M: ${kktpConfig.mahirMin}-${kktpConfig.mahirMax})`, pageW - 14, 35, { align: "right" });

  const subCount = Math.max(1, subjectCols.length);
  const headRow1 = [
    { content: "NO", rowSpan: 2, styles: { halign: "center", valign: "middle" } },
    { content: "NAMA MURID", rowSpan: 2, styles: { halign: "left", valign: "middle" } },
    { content: "MATA PELAJARAN", colSpan: subCount, styles: { halign: "center", valign: "middle" } },
    { content: "JUMLAH", rowSpan: 2, styles: { halign: "center", valign: "middle" } },
    { content: "RATA-RATA", rowSpan: 2, styles: { halign: "center", valign: "middle" } },
    { content: "TAHAPAN CAPAIAN PEMBELAJARAN", rowSpan: 2, styles: { halign: "center", valign: "middle" } },
    { content: "RANK", rowSpan: 2, styles: { halign: "center", valign: "middle" } }
  ];
  const headRow2 = (subjectCols.length > 0 ? subjectCols : [{ code: "-" }]).map((c) => ({
    content: c.code,
    styles: { halign: "center", valign: "middle" }
  }));

  const body = rows.map((r) => [
    r.no,
    r.namaLengkap,
    ...(subjectCols.length > 0 ? subjectCols.map((c) => (r.scores[c.name] !== null ? formatScoreNumber(r.scores[c.name]) : "-")) : ["-"]),
    r.jumlahDisplay,
    r.rataRataDisplay,
    r.capaian,
    r.rank !== null ? r.rank : "-"
  ]);

  if (typeof doc.autoTable === "function") {
    doc.autoTable({
      startY: 39,
      head: [headRow1, headRow2],
      body,
      theme: "grid",
      styles: { font: "times", fontSize: 8, cellPadding: 1.8, lineColor: [15, 23, 42], lineWidth: 0.2, textColor: [15, 23, 42] },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        1: { halign: "left", cellWidth: 46 }
      }
    });
  }

  let curY = (doc.lastAutoTable?.finalY || 140) + 6;
  const pageH = doc.internal.pageSize.getHeight();
  if (curY + 42 > pageH) {
    doc.addPage();
    curY = 16;
  }

  doc.setFont("times", "bold");
  doc.setFontSize(8.5);
  doc.text("Keterangan Mapel:", 14, curY);
  doc.setFont("times", "normal");
  const legendText = subjectCols.map((c) => `${c.code} : ${c.full}`).join("   |   ");
  const splitLegend = doc.splitTextToSize(legendText, pageW - 28);
  doc.text(splitLegend, 14, curY + 4);

  const sigY = curY + 4 + splitLegend.length * 4 + 6;
  const rightX = pageW - 75;
  doc.text(sig.mengetahuiLabel, 20, sigY);
  doc.text(sig.jabatanKepsek, 20, sigY + 4);
  doc.setFont("times", "bold");
  doc.text(sig.namaKepsek || "______________________", 20, sigY + 18);
  doc.setFont("times", "normal");
  doc.text(`NIP. ${sig.nipKepsek || "-"}`, 20, sigY + 22);

  doc.text(`${sig.tempatCetak}, ${sig.tanggalFormatted}`, rightX, sigY);
  doc.text(sig.jabatanGuru, rightX, sigY + 4);
  doc.setFont("times", "bold");
  doc.text(sig.namaGuru || "______________________", rightX, sigY + 18);
  doc.setFont("times", "normal");
  doc.text(`NIP. ${sig.nipGuru || "-"}`, rightX, sigY + 22);

  doc.save(`Rekap_Nilai_SAS_${kelas}_${semester.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
  return true;
}

export async function exportSasRekapDocx(sasData) {
  const docxNs = window.docx;
  if (!docxNs || !docxNs.Document || !docxNs.Packer) {
    showToast("Library DOCX belum termuat.", "error");
    return false;
  }
  const {
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
    WidthType, AlignmentType, VerticalMergeType, PageOrientation
  } = docxNs;
  const { kelas, semester, tahunPelajaran, kktpConfig, subjectCols, rows } = sasData;
  const school = state.settings.school || {};
  const sig = getResolvedPrintSignatureContext("sas_rekap", { kelas }, kelas);
  const subCount = Math.max(1, subjectCols.length);

  const makeCell = (text, opts = {}) =>
    new TableCell({
      columnSpan: opts.colSpan,
      rowSpan: opts.rowSpan,
      verticalMerge: opts.vMerge,
      children: [
        new Paragraph({
          alignment: opts.left ? AlignmentType.LEFT : AlignmentType.CENTER,
          children: [new TextRun({ text: String(text ?? ""), bold: Boolean(opts.bold), size: 17 })]
        })
      ]
    });

  const headerRow1 = new TableRow({
    tableHeader: true,
    children: [
      makeCell("NO", { bold: true, vMerge: VerticalMergeType.RESTART }),
      makeCell("NAMA MURID", { bold: true, vMerge: VerticalMergeType.RESTART }),
      makeCell("MATA PELAJARAN", { bold: true, colSpan: subCount }),
      makeCell("JUMLAH", { bold: true, vMerge: VerticalMergeType.RESTART }),
      makeCell("RATA-RATA", { bold: true, vMerge: VerticalMergeType.RESTART }),
      makeCell("TAHAPAN CAPAIAN PEMBELAJARAN", { bold: true, vMerge: VerticalMergeType.RESTART }),
      makeCell("RANK", { bold: true, vMerge: VerticalMergeType.RESTART })
    ]
  });

  const headerRow2 = new TableRow({
    tableHeader: true,
    children: [
      makeCell("", { vMerge: VerticalMergeType.CONTINUE }),
      makeCell("", { vMerge: VerticalMergeType.CONTINUE }),
      ...(subjectCols.length > 0 ? subjectCols : [{ code: "-" }]).map((c) => makeCell(c.code, { bold: true })),
      makeCell("", { vMerge: VerticalMergeType.CONTINUE }),
      makeCell("", { vMerge: VerticalMergeType.CONTINUE }),
      makeCell("", { vMerge: VerticalMergeType.CONTINUE }),
      makeCell("", { vMerge: VerticalMergeType.CONTINUE })
    ]
  });

  const dataRows = rows.map(
    (r) =>
      new TableRow({
        children: [
          makeCell(r.no),
          makeCell(r.namaLengkap, { left: true }),
          ...(subjectCols.length > 0
            ? subjectCols.map((c) => makeCell(r.scores[c.name] !== null ? formatScoreNumber(r.scores[c.name]) : "-"))
            : [makeCell("-")]),
          makeCell(r.jumlahDisplay, { bold: true }),
          makeCell(r.rataRataDisplay, { bold: true }),
          makeCell(r.capaian),
          makeCell(r.rank !== null ? r.rank : "-", { bold: true })
        ]
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { size: { orientation: PageOrientation ? PageOrientation.LANDSCAPE : "landscape" } }
        },
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "REKAP NILAI SUMATIF AKHIR SEMESTER", bold: true, size: 24 })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: school.schoolName || "SD NEGERI 40 BANDA ACEH", bold: true, size: 20 })] }),
          new Paragraph({ children: [new TextRun({ text: `KELAS : ${kelas}   |   SEMESTER : ${semester}   |   TAHUN PELAJARAN : ${tahunPelajaran}`, size: 18 })] }),
          new Paragraph({ children: [new TextRun({ text: `KKTP : ${kktpConfig.kktp} (Butuh Intervensi: ${kktpConfig.butuhMin}-${kktpConfig.butuhMax}, Berkembang: ${kktpConfig.berkMin}-${kktpConfig.berkMax}, Layak: ${kktpConfig.layakMin}-${kktpConfig.layakMax}, Mahir: ${kktpConfig.mahirMin}-${kktpConfig.mahirMax})`, size: 16 })] }),
          new Paragraph({ text: "" }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headerRow1, headerRow2, ...dataRows] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "Keterangan Mapel:", bold: true, size: 17 })] }),
          ...subjectCols.map((c) => new Paragraph({ children: [new TextRun({ text: `- ${c.code} : ${c.full}`, size: 16 })] })),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: `${sig.tempatCetak}, ${sig.tanggalFormatted} | ${sig.jabatanGuru}: ${sig.namaGuru} (NIP. ${sig.nipGuru || "-"})`, size: 17 })] }),
          new Paragraph({ children: [new TextRun({ text: `${sig.jabatanKepsek}: ${sig.namaKepsek} (NIP. ${sig.nipKepsek || "-"})`, size: 17 })] })
        ]
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `Rekap_Nilai_SAS_${kelas}_${semester.replace(/[^a-zA-Z0-9]/g, "_")}.docx`);
  return true;
}
