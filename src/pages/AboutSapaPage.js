import { COPYRIGHT_TEXT } from "../lib/config.js";
import { escapeHtml, renderSapaLogoBadge } from "../utils/formatters.js";

export function renderAboutSapaPage() {
  const functions = [
    "Mengelola data sekolah, kelas, guru, dan peserta didik.",
    "Mengelola mata pelajaran dan penugasan guru.",
    "Mengatur KKTP berdasarkan kelas dan mata pelajaran.",
    "Menyusun bank soal dan paket asesmen.",
    "Mendukung pelaksanaan ujian dan evaluasi pembelajaran.",
    "Memantau pelaksanaan asesmen.",
    "Mengolah nilai secara otomatis dan terintegrasi.",
    "Menyusun rekapitulasi nilai.",
    "Menghasilkan Laporan Hasil Belajar Murid.",
    "Mendukung ekspor dan pencetakan dokumen akademik."
  ];

  const benefits = [
    "Mempermudah pekerjaan administrasi sekolah.",
    "Membantu guru mengelola penilaian.",
    "Meminimalkan kesalahan penghitungan nilai.",
    "Mempercepat penyusunan laporan hasil belajar.",
    "Membantu sekolah melakukan monitoring akademik.",
    "Meningkatkan keteraturan dan efisiensi pengelolaan data pendidikan."
  ];

  return `
    <div class="space-y-6">
      <section class="rounded-3xl bg-gradient-to-br from-[#0B192C] via-[#102542] to-[#17355E] text-white p-6 sm:p-8 shadow-md border border-blue-900/50 space-y-4">
        <div class="flex items-center gap-4">
          ${renderSapaLogoBadge("w-14 h-14")}
          <div>
            <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight">SAPA — Sistem Administrasi dan Penilaian Akademik</h2>
            <p class="text-xs sm:text-sm text-blue-200 mt-1">SD Negeri 40 Banda Aceh</p>
          </div>
        </div>
        <div class="space-y-3 text-xs sm:text-sm text-blue-100/95 leading-relaxed max-w-4xl">
          <p>
            SAPA merupakan aplikasi administrasi dan pengelolaan penilaian akademik yang dikembangkan untuk mendukung pelaksanaan kegiatan pendidikan di lingkungan sekolah dasar.
          </p>
          <p>
            Aplikasi ini dirancang untuk membantu sekolah dan guru dalam mengelola data akademik, administrasi guru, data peserta didik, kehadiran, pelaksanaan asesmen, pengolahan nilai, serta penyusunan laporan hasil belajar secara terintegrasi.
          </p>
          <p>
            Melalui SAPA, pengelolaan administrasi dan evaluasi pembelajaran diharapkan menjadi lebih tertata, efektif, akurat, transparan, dan mudah diakses sesuai hak pengguna.
          </p>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4 sapa-card-3d">
          <h3 class="text-base font-extrabold text-[#0B192C] flex items-center gap-2">
            <i data-lucide="layers" class="w-5 h-5 text-[#2563EB]"></i>
            <span>Fungsi dan Kegunaan SAPA</span>
          </h3>
          <ol class="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5">
            ${functions.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
          </ol>
        </section>

        <section class="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4 sapa-card-3d flex flex-col justify-between">
          <div class="space-y-4">
            <h3 class="text-base font-extrabold text-[#0B192C] flex items-center gap-2">
              <i data-lucide="check-circle-2" class="w-5 h-5 text-emerald-600"></i>
              <span>Manfaat SAPA</span>
            </h3>
            <ul class="space-y-2.5 text-xs sm:text-sm text-slate-700">
              ${benefits
                .map(
                  (b) => `
                <li class="flex items-start gap-2.5">
                  <span class="w-2 h-2 rounded-full bg-[#2563EB] mt-1.5 shrink-0"></span>
                  <span>${escapeHtml(b)}</span>
                </li>`
                )
                .join("")}
            </ul>
          </div>

          <div class="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span class="font-bold text-slate-500">Identitas Pemilik</span>
            <span class="font-extrabold text-[#0B192C]">${escapeHtml(COPYRIGHT_TEXT)}</span>
          </div>
        </section>
      </div>
    </div>
  `;
}
