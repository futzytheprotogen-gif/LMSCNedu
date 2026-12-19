import type { Metadata } from "next";
import Link from "next/link";
import FeatureCarousel from "@/components/FeatureCarousel";
import LandingDashboardPreview from "@/components/LandingDashboardPreview";
import LandingAnimations from "@/components/LandingAnimations";
import ThemeSelector from "@/components/ThemeSelector";
import BrandMark from "@/components/BrandMark";
import UiIcon from "@/components/UiIcon";
import AnimatedCard from "@/components/AnimatedCard";
import { Card, CardTitle } from "@/components/ui/card";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import {
  BarChart3,
  BookOpen,
  Eye,
  GraduationCap,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "CN Edu — Sistem Belajar Terpadu untuk SMK",
  description:
    "CN Edu menyatukan materi, tugas, ujian, dan nilai sekolah dalam satu tempat untuk Admin, Kepala Sekolah, Kurikulum, Guru, dan Siswa.",
};

const FITUR = [
  {
    judul: "Materi Pembelajaran",
    deskripsi:
      "Guru mengunggah materi dalam bentuk PDF atau tautan langsung ke kelasnya masing-masing. Siswa membukanya kapan saja tanpa perlu grup chat terpisah.",
  },
  {
    judul: "Tugas & Asesmen",
    deskripsi:
      "Kuis, ujian online, dan tugas dibuat dalam satu alur yang sama. Soal pilihan ganda dinilai otomatis, essay tetap bisa diperiksa manual oleh guru.",
  },
  {
    judul: "Penilaian",
    deskripsi:
      "Nilai per mapel, per kelas, dan per jurusan terkumpul otomatis dari hasil asesmen. Tinggal diunduh ke Excel saat dibutuhkan untuk rapor.",
  },
  {
    judul: "Manajemen Akademik",
    deskripsi:
      "Admin mengatur kelas, akun, dan penugasan guru dari satu dashboard. Kepala Sekolah dan Kurikulum memantau tanpa harus minta laporan manual.",
  },
];

const ROLE = [
  {
    ikon: ShieldCheck,
    nama: "Admin",
    deskripsi: "Mengelola akun, kelas, dan menangani laporan lupa password.",
  },
  {
    ikon: Eye,
    nama: "Kepala Sekolah",
    deskripsi: "Memantau seluruh kelas dan nilai tanpa perlu mengubah data apa pun.",
  },
  {
    ikon: BarChart3,
    nama: "Kurikulum",
    deskripsi: "Meninjau asesmen dan capaian akademik di semua jurusan.",
  },
  {
    ikon: BookOpen,
    nama: "Guru",
    deskripsi: "Membuat materi, tugas, dan asesmen untuk kelas yang diampu.",
  },
  {
    ikon: GraduationCap,
    nama: "Siswa",
    deskripsi: "Belajar, mengerjakan tugas, dan melihat pengumuman kelas.",
  },
];

const JURUSAN = ["DKV", "TJKT", "PPLG", "Pemasaran", "MPLB"];

export default function HalamanBeranda() {
  return (
    <div className={styles.wadah} data-home-page>
      <LandingAnimations />
      {/* Toggle nav mobile murni CSS, tanpa JS */}
      <input type="checkbox" id="nav-toggle" className={styles.navToggleInput} />

      <header className={styles.navbar}>
        <div className={styles.navbarInner}>
          <span className={styles.logo}><BrandMark className={styles.logoMark} />CN Edu</span>

          <nav className={styles.navLinks}>
            <a href="#fitur">Fitur</a>
            <a href="#role">Role</a>
            <a href="#kenapa">Kenapa CN Edu</a>
          </nav>

          <div className={styles.navActions}>
            <div className={styles.desktopTheme}><ThemeSelector /></div>
            <Link href="/login" className={styles.tombolMasukKecil}>
              Masuk <ArrowUpRight aria-hidden="true" size={15} />
            </Link>
            <label htmlFor="nav-toggle" className={styles.hamburger} aria-label="Buka menu">
              <span />
              <span />
              <span />
            </label>
          </div>
        </div>

        <div className={styles.navMobileMenu}>
          <div className={styles.mobileTheme}><ThemeSelector /></div>
          <a href="#fitur"><UiIcon className={styles.mobileNavIcon} name="book" />Fitur</a>
          <a href="#role"><UiIcon className={styles.mobileNavIcon} name="students" />Role</a>
          <a href="#kenapa"><UiIcon className={styles.mobileNavIcon} name="info" />Kenapa CN Edu</a>
          <Link href="/login"><UiIcon className={styles.mobileNavIcon} name="user-plus" />Masuk</Link>
        </div>
      </header>

      {/* ---- HERO ---- */}
      <section className={styles.hero}>
        <div className={styles.heroTeks} data-home-hero-copy>
          <span className={styles.heroEyebrow}>PLATFORM BELAJAR TERPADU SMK</span>
          <h1 className={styles.heroJudul}>
            <span>Belajar lebih terarah.</span>
            <span>Bersama CN Edu.</span>
          </h1>
          <p className={styles.heroSub}>
            Ruang belajar terpadu untuk kelas, materi, asesmen, tugas, dan hasil
            belajar seluruh sekolah.
          </p>
          <div className={styles.heroTombol}>
            <ShimmerButton href="/login">Masuk ke akun</ShimmerButton>
            <a href="#fitur" className={styles.tombolSekunder}>
              Lihat fitur
            </a>
          </div>
        </div>

      </section>

      <LandingDashboardPreview />

      {/* ---- STATS ---- */}
      <section className={styles.statsWadah} data-home-reveal>
        <div className={styles.stats}>
          <div className={styles.statItem}>
            <span className={styles.statAngka}>5</span>
            <span className={styles.statLabel}>Role berbeda, satu sistem</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statAngka}>5</span>
            <span className={styles.statLabel}>Jurusan didukung</span>
          </div>
          <div className={styles.statItem}>
            <span className={`${styles.statAngka} ${styles.statAngkaSorot}`}>63</span>
            <span className={styles.statLabel}>Kelas jurusan tersedia</span>
          </div>
        </div>
      </section>

      {/* ---- APA ITU ---- */}
      <section className={styles.tentang} data-home-reveal>
        <h2 className={styles.judulSeksi}>
          Materi, tugas, dan nilai sering tercecer di tempat berbeda-beda.
        </h2>
        <p className={styles.paragrafTentang}>
          Materi dikirim lewat grup WhatsApp, tugas dikumpulkan lewat Google
          Form, nilai direkap manual di Excel — ketiganya jarang nyambung satu
          sama lain. CN Edu dibangun supaya guru dan siswa cukup buka satu
          aplikasi untuk urusan itu semua, dan admin punya gambaran utuh tanpa
          perlu menghubungi tiap guru satu per satu.
        </p>
      </section>

      {/* ---- FITUR ---- */}
      <div id="fitur" data-home-reveal><FeatureCarousel fitur={FITUR} /></div>

      {/* ---- ROLE ---- */}
      <section className={styles.roleSeksi} id="role" data-home-reveal>
        <h2 className={styles.judulSeksiTerang}>Dibuat untuk semua yang terlibat</h2>
        <p className={styles.subSeksiTerang}>
          Tiap orang di sekolah dapat akses yang sesuai dengan tanggung jawabnya
          — tidak lebih, tidak kurang.
        </p>

        <div className={styles.daftarRole}>
          {ROLE.map((r, index) => (
            <AnimatedCard index={index} key={r.nama}>
              <Card className={`${styles.kartuRole} flex-row items-start gap-4 rounded-2xl border-white/15 bg-white/5 p-5 text-white shadow-none ring-white/10 backdrop-blur-xl`}>
                <span className={styles.inisialRole} aria-hidden="true">
                  <r.ikon size={20} strokeWidth={1.8} />
                </span>
                <div>
                  <CardTitle className={styles.namaRole}>{r.nama}</CardTitle>
                  <p className={styles.deskripsiRole}>{r.deskripsi}</p>
                </div>
              </Card>
            </AnimatedCard>
          ))}
        </div>
      </section>

      {/* ---- KENAPA ---- */}
      <section className={styles.kenapa} id="kenapa" data-home-reveal>
        <h2 className={styles.judulSeksi}>Kenapa sekolah pindah ke CN Edu</h2>

        <div className={styles.perbandingan}>
          <div className={styles.kolomSebelum}>
            <span className={styles.labelKolom}>Cara lama</span>
            <ul>
              <li>Materi tersebar di grup WhatsApp dan Google Drive</li>
              <li>Nilai direkap manual, rawan salah input</li>
              <li>Kepala sekolah harus minta laporan satu-satu ke guru</li>
              <li>Password siswa dan guru sering lupa tanpa cara aman untuk reset</li>
            </ul>
          </div>
          <div className={styles.kolomSesudah}>
            <span className={styles.labelKolom}>Dengan CN Edu</span>
            <ul>
              <li>Materi dan tugas ada di kelasnya masing-masing</li>
              <li>Nilai pilihan ganda dihitung otomatis dari sistem</li>
              <li>Kepala Sekolah dan Kurikulum bisa memantau langsung, kapan saja</li>
              <li>Reset password lewat OTP yang diverifikasi admin sekolah</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---- JURUSAN ---- */}
      <section className={styles.jurusanSeksi} data-home-reveal>
        <h2 className={styles.judulSeksi}>Mendukung semua jurusan di SMK</h2>
        <div className={styles.daftarJurusan}>
          {JURUSAN.map((j) => (
            <span key={j} className={styles.chipJurusan}>
              {j}
            </span>
          ))}
        </div>
      </section>

      {/* ---- CTA ---- */}
      <section className={styles.cta}>
        <div className={styles.ctaCard} data-home-reveal>
          <span className={styles.heroEyebrow}>MULAI DARI SATU LANGKAH</span>
          <h2 className={styles.ctaJudul}>Siap belajar lebih terarah?</h2>
          <p className={styles.ctaSub}>
            Masuk dengan akun yang sudah didaftarkan admin sekolah kamu.
          </p>
          <ShimmerButton href="/login">Masuk sekarang</ShimmerButton>
        </div>
      </section>

    </div>
  );
}