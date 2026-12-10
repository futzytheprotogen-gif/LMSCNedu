"use client";

import { useCallback, useEffect, useState } from "react";
import EmptyStateFox from "@/components/EmptyStateFox";
import UiIcon from "@/components/UiIcon";
import styles from "./page.module.css";

type Periode = "semua" | "30hari" | "semester1" | "semester2" | "rentang";
type Semester = "semester1" | "semester2";

interface RentangTanggal {
  mulai: string;
  akhir: string;
}

function tahunAjaranMulai(tanggal: Date) {
  return tanggal.getMonth() >= 6 ? tanggal.getFullYear() : tanggal.getFullYear() - 1;
}

function rentangSemester(semester: Semester, tahunMulai: number): RentangTanggal {
  if (semester === "semester1") {
    return { mulai: `${tahunMulai}-07-01`, akhir: `${tahunMulai}-12-31` };
  }
  const tahunGenap = tahunMulai + 1;
  return { mulai: `${tahunGenap}-01-01`, akhir: `${tahunGenap}-06-30` };
}

function formatTanggal(tanggal: string) {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  return new Date(tahun, bulan - 1, hari).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface SiswaNilai {
  id: string;
  nama: string;
  rataRata: number;
}

interface AktivitasGuru {
  id: string;
  nama: string;
  mapel: string[];
  jumlahAsesmen: number;
  jumlahMateri: number;
  jumlahTugas: number;
}

interface KelasNilai {
  id: string;
  judul: string;
  rataRataNilaiKelas: number | null;
  totalSiswaMengerjakan: number;
  siswaTertinggi: SiswaNilai | null;
  siswaTerendah: SiswaNilai | null;
  guru: AktivitasGuru[];
}

interface DataRekap {
  periode: Periode;
  kelas: KelasNilai[];
  ringkasan: {
    kelasNilaiTertinggi: { id: string; judul: string; rataRata: number } | null;
    kelasNilaiTerendah: { id: string; judul: string; rataRata: number } | null;
  };
}

function formatNilai(nilai: number | null) {
  return nilai === null
    ? "Belum ada nilai"
    : nilai.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

function lebarBar(nilai: number) {
  return `${Math.max(0, Math.min(100, nilai))}%`;
}

function jumlahAktivitas(guru: AktivitasGuru) {
  return guru.jumlahAsesmen + guru.jumlahMateri + guru.jumlahTugas;
}

export default function HalamanRekapNilai() {
  const [periode, setPeriode] = useState<Periode>("semua");
  const [tahunMulai, setTahunMulai] = useState(() => tahunAjaranMulai(new Date()));
  const [tanggalMulai, setTanggalMulai] = useState(
    () => rentangSemester("semester1", tahunAjaranMulai(new Date())).mulai
  );
  const [tanggalAkhir, setTanggalAkhir] = useState(
    () => rentangSemester("semester1", tahunAjaranMulai(new Date())).akhir
  );
  const [rekap, setRekap] = useState<DataRekap | null>(null);
  const [sedangMuat, setSedangMuat] = useState(true);
  const [sedangEkspor, setSedangEkspor] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorEkspor, setErrorEkspor] = useState<string | null>(null);

  const muat = useCallback(async () => {
    const memakaiRentangTanggal = periode === "semester1" || periode === "semester2" || periode === "rentang";
    if (memakaiRentangTanggal && (!tanggalMulai || !tanggalAkhir || tanggalMulai > tanggalAkhir)) {
      setRekap(null);
      setError("Tanggal awal dan akhir harus diisi dengan rentang yang valid.");
      setSedangMuat(false);
      return;
    }

    setSedangMuat(true);
    setError(null);
    try {
      const parameter = new URLSearchParams({ periode });
      if (memakaiRentangTanggal) {
        parameter.set("mulai", tanggalMulai);
        parameter.set("akhir", tanggalAkhir);
      }
      const response = await fetch(`/api/kurikulum/rekap-nilai?${parameter}`, { cache: "no-store" });
      const hasil = await response.json();
      if (!response.ok) throw new Error(hasil.pesan ?? "Gagal memuat rekap nilai.");
      setRekap(hasil.data as DataRekap);
    } catch (tertangkap) {
      setError(tertangkap instanceof Error ? tertangkap.message : "Tidak dapat terhubung ke server.");
    } finally {
      setSedangMuat(false);
    }
  }, [periode, tanggalMulai, tanggalAkhir]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void muat(); }, 0);
    return () => window.clearTimeout(timer);
  }, [muat]);

  async function eksporExcel() {
    if (!rekap) return;

    setSedangEkspor(true);
    setErrorEkspor(null);
    try {
      const { default: ExcelJS } = await import("exceljs");
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "CN Edu";
      workbook.created = new Date();

      const sheetRekap = workbook.addWorksheet("Rekap Kelas", {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      sheetRekap.columns = [
        { header: "Kelas", key: "kelas", width: 24 },
        { header: "Rata-rata kelas", key: "rataRataKelas", width: 18 },
        { header: "Siswa mengerjakan", key: "jumlahSiswa", width: 20 },
        { header: "Siswa nilai tertinggi", key: "siswaTertinggi", width: 28 },
        { header: "Rata-rata tertinggi", key: "nilaiTertinggi", width: 20 },
        { header: "Siswa nilai terendah", key: "siswaTerendah", width: 28 },
        { header: "Rata-rata terendah", key: "nilaiTerendah", width: 20 },
      ];
      sheetRekap.addRows(rekap.kelas.map((kelas) => ({
        kelas: kelas.judul,
        rataRataKelas: kelas.rataRataNilaiKelas ?? "",
        jumlahSiswa: kelas.totalSiswaMengerjakan,
        siswaTertinggi: kelas.siswaTertinggi?.nama ?? "",
        nilaiTertinggi: kelas.siswaTertinggi?.rataRata ?? "",
        siswaTerendah: kelas.siswaTerendah?.nama ?? "",
        nilaiTerendah: kelas.siswaTerendah?.rataRata ?? "",
      })));

      const sheetAktivitas = workbook.addWorksheet("Aktivitas Guru", {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      sheetAktivitas.columns = [
        { header: "Kelas", key: "kelas", width: 24 },
        { header: "Nama guru", key: "guru", width: 28 },
        { header: "Mata pelajaran", key: "mapel", width: 32 },
        { header: "Asesmen", key: "asesmen", width: 12 },
        { header: "Tugas", key: "tugas", width: 12 },
        { header: "Materi", key: "materi", width: 12 },
        { header: "Total aktivitas", key: "total", width: 18 },
      ];
      sheetAktivitas.addRows(rekap.kelas.flatMap((kelas) => kelas.guru.map((guru) => ({
        kelas: kelas.judul,
        guru: guru.nama,
        mapel: guru.mapel.join(", "),
        asesmen: guru.jumlahAsesmen,
        tugas: guru.jumlahTugas,
        materi: guru.jumlahMateri,
        total: jumlahAktivitas(guru),
      }))));

      for (const sheet of [sheetRekap, sheetAktivitas]) {
        const header = sheet.getRow(1);
        header.font = { bold: true, color: { argb: "FFFFFFFF" } };
        header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } };
        header.alignment = { vertical: "middle" };
        header.height = 24;
        sheet.autoFilter = { from: "A1", to: { row: 1, column: sheet.columnCount } };
      }

      sheetRekap.getColumn("rataRataKelas").numFmt = "0.0";
      sheetRekap.getColumn("nilaiTertinggi").numFmt = "0.0";
      sheetRekap.getColumn("nilaiTerendah").numFmt = "0.0";

      const buffer = await workbook.xlsx.writeBuffer();
      const file = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      const namaPeriode = periode === "semua"
        ? "semua-waktu"
        : periode === "30hari"
          ? "30-hari"
          : `${tanggalMulai}-${tanggalAkhir}`;
      link.download = `rekap-nilai-${namaPeriode}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (tertangkap) {
      console.error("Gagal mengekspor rekap nilai:", tertangkap);
      setErrorEkspor("File Excel gagal dibuat. Silakan coba lagi.");
    } finally {
      setSedangEkspor(false);
    }
  }

  const adaNilai = rekap?.kelas.some((kelas) => kelas.rataRataNilaiKelas !== null) ?? false;
  const memilihSemester = periode === "semester1" || periode === "semester2";
  const memakaiRentangTanggal = memilihSemester || periode === "rentang";
  const awalTahunAjaranSaatIni = tahunAjaranMulai(new Date());
  const daftarTahunAjaran = Array.from({ length: 7 }, (_, indeks) => awalTahunAjaranSaatIni - indeks);

  function ubahPeriode(nilai: Periode) {
    setPeriode(nilai);
    if (nilai === "semester1" || nilai === "semester2") {
      const rentang = rentangSemester(nilai, tahunMulai);
      setTanggalMulai(rentang.mulai);
      setTanggalAkhir(rentang.akhir);
    }
  }

  function ubahTahunAjaran(tahun: number) {
    setTahunMulai(tahun);
    if (periode === "semester1" || periode === "semester2") {
      const rentang = rentangSemester(periode, tahun);
      setTanggalMulai(rentang.mulai);
      setTanggalAkhir(rentang.akhir);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <div className={styles.breadcrumb}>Kurikulum <span>/</span> Rekap Nilai</div>
          <h1><UiIcon className={styles.titleGlyph} name="chart" /><span>Rekap Nilai</span></h1>
          <p>Bandingkan rata-rata kelas dan lihat siswa dengan nilai tertinggi serta terendah.</p>
        </div>
        <div className={styles.headerActions}>
          <label className={styles.periodFilter}>
            <span>Periode rekap</span>
            <select value={periode} onChange={(event) => ubahPeriode(event.target.value as Periode)}>
              <option value="semua">Semua Waktu</option>
              <option value="30hari">30 Hari Terakhir</option>
              <option value="semester1">Semester 1 · Ganjil</option>
              <option value="semester2">Semester 2 · Genap</option>
              <option value="rentang">Rentang Khusus</option>
            </select>
          </label>
          {memilihSemester && (
            <label className={styles.periodFilter}>
              <span>Tahun ajaran</span>
              <select value={tahunMulai} onChange={(event) => ubahTahunAjaran(Number(event.target.value))}>
                {daftarTahunAjaran.map((tahun) => (
                  <option value={tahun} key={tahun}>{tahun}/{tahun + 1}</option>
                ))}
              </select>
            </label>
          )}
          <button
            className={styles.exportButton}
            type="button"
            onClick={() => void eksporExcel()}
            disabled={sedangMuat || sedangEkspor || !rekap || !!error}
          >
            {sedangEkspor ? "Menyiapkan Excel..." : "Unduh Excel"}
          </button>
        </div>
      </header>

      {memakaiRentangTanggal && (
        <div className={styles.dateRange} aria-label="Rentang waktu rekap">
          <label>
            <span>Tanggal mulai</span>
            <input
              type="date"
              value={tanggalMulai}
              onChange={(event) => {
                setTanggalMulai(event.target.value);
                setPeriode("rentang");
              }}
            />
          </label>
          <span className={styles.dateRangeSeparator}>sampai</span>
          <label>
            <span>Tanggal akhir</span>
            <input
              type="date"
              value={tanggalAkhir}
              onChange={(event) => {
                setTanggalAkhir(event.target.value);
                setPeriode("rentang");
              }}
            />
          </label>
          <p>
            {memilihSemester
              ? `Semester ${periode === "semester1" ? "1 · Ganjil" : "2 · Genap"} · Tahun ajaran ${tahunMulai}/${tahunMulai + 1}`
              : "Rentang tanggal pilihan"}: <strong>{tanggalMulai ? formatTanggal(tanggalMulai) : "—"} – {tanggalAkhir ? formatTanggal(tanggalAkhir) : "—"}</strong>
            <span> · Tanggal bisa disesuaikan dengan kalender sekolah.</span>
          </p>
        </div>
      )}

      {errorEkspor && <p className={styles.exportError} role="alert">{errorEkspor}</p>}

      {sedangMuat ? (
        <div className={styles.classList} aria-label="Memuat rekap nilai">
          {[0, 1, 2].map((item) => <div className={styles.classSkeleton} key={item} />)}
        </div>
      ) : error ? (
        <section className={styles.errorState} role="alert">
          <span><UiIcon className={styles.stateGlyph} name="info" /></span>
          <h2>Rekap belum dapat dimuat</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void muat()}>Coba lagi</button>
        </section>
      ) : rekap ? (
        <>
          <section className={styles.summaryGrid} aria-label="Ringkasan rata-rata kelas">
            <article className={`${styles.summaryCard} ${styles.bestCard}`}>
              <div className={styles.summaryTop}>
                <span className={styles.summaryIcon}><UiIcon className={styles.glyph} name="trophy" /></span>
                <span>RATA-RATA TERTINGGI</span>
              </div>
              {rekap.ringkasan.kelasNilaiTertinggi ? (
                <>
                  <h2>{rekap.ringkasan.kelasNilaiTertinggi.judul}</h2>
                  <strong>{formatNilai(rekap.ringkasan.kelasNilaiTertinggi.rataRata)}<small> / 100</small></strong>
                </>
              ) : <div className={styles.summaryEmpty}>Belum ada nilai untuk dibandingkan.</div>}
            </article>
            <article className={`${styles.summaryCard} ${styles.attentionCard}`}>
              <div className={styles.summaryTop}>
                <span className={styles.summaryIcon}><UiIcon className={styles.glyph} name="info" /></span>
                <span>RATA-RATA TERENDAH</span>
              </div>
              {rekap.ringkasan.kelasNilaiTerendah ? (
                <>
                  <h2>{rekap.ringkasan.kelasNilaiTerendah.judul}</h2>
                  <strong>{formatNilai(rekap.ringkasan.kelasNilaiTerendah.rataRata)}<small> / 100</small></strong>
                </>
              ) : <div className={styles.summaryEmpty}>Belum ada nilai untuk dibandingkan.</div>}
            </article>
          </section>

          {!adaNilai && (
            <div className={styles.noGrades}>
              <span className={styles.noteIcon}><UiIcon className={styles.glyph} name="info" /></span>
              <p><strong>Belum ada nilai asesmen.</strong> Rekap akan terisi setelah siswa menyelesaikan asesmen yang sudah dinilai.</p>
            </div>
          )}

          <section className={styles.rankingSection} aria-labelledby="class-ranking-title">
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}><UiIcon className={styles.smallGlyph} name="chart" />PERBANDINGAN NILAI</span>
                <h2 id="class-ranking-title">Rata-rata per kelas</h2>
              </div>
              <small>
                {rekap.kelas.length} kelas · {
                  periode === "semua" ? "Semua waktu"
                    : periode === "30hari" ? "30 hari terakhir"
                      : `${formatTanggal(tanggalMulai)} – ${formatTanggal(tanggalAkhir)}`
                }
              </small>
            </div>

            {rekap.kelas.length ? (
              <div className={styles.classList}>
                {rekap.kelas.map((kelas) => {
                  const totalAktivitasKelas = kelas.guru.reduce((total, guru) => total + jumlahAktivitas(guru), 0);
                  const peringkat = kelas.rataRataNilaiKelas === null
                    ? null
                    : rekap.kelas.findIndex((item) => item.id === kelas.id) + 1;

                  return (
                    <article className={styles.classCard} key={kelas.id}>
                      <div className={styles.classHeader}>
                        <div className={styles.classIdentity}>
                          <span className={styles.rank}>{peringkat === null ? "—" : `#${peringkat}`}</span>
                          <div>
                            <h3>{kelas.judul}</h3>
                            <p>{kelas.totalSiswaMengerjakan} siswa sudah mengerjakan asesmen</p>
                          </div>
                        </div>
                        <div className={styles.scoreValue}>
                          {formatNilai(kelas.rataRataNilaiKelas)}
                          {kelas.rataRataNilaiKelas !== null && <small>/100</small>}
                        </div>
                      </div>

                      {kelas.rataRataNilaiKelas !== null && (
                        <div
                          className={styles.scoreTrack}
                          role="progressbar"
                          aria-label={`Rata-rata nilai ${kelas.judul}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(kelas.rataRataNilaiKelas)}
                        >
                          <span style={{ width: lebarBar(kelas.rataRataNilaiKelas) }} />
                        </div>
                      )}

                      <div className={styles.studentGrid}>
                        <div className={styles.studentMetric}>
                          <span>Nilai tertinggi</span>
                          {kelas.siswaTertinggi ? (
                            <strong>{kelas.siswaTertinggi.nama}<small>{formatNilai(kelas.siswaTertinggi.rataRata)}</small></strong>
                          ) : <strong className={styles.unavailable}>Belum ada</strong>}
                        </div>
                        <div className={styles.studentMetric}>
                          <span>Nilai terendah</span>
                          {kelas.siswaTerendah ? (
                            <strong>{kelas.siswaTerendah.nama}<small>{formatNilai(kelas.siswaTerendah.rataRata)}</small></strong>
                          ) : <strong className={styles.unavailable}>Belum ada</strong>}
                        </div>
                      </div>

                      <details className={styles.activityDetails}>
                        <summary>
                          <span>Aktivitas guru</span>
                          <small>{totalAktivitasKelas} aktivitas tercatat</small>
                        </summary>
                        <p className={styles.activityNote}>Hitungan mencakup asesmen, tugas, dan materi yang dikirim pada periode ini.</p>
                        {kelas.guru.length ? (
                          <ul className={styles.teacherList}>
                            {kelas.guru.map((guru) => (
                              <li key={guru.id}>
                                <div className={styles.teacherName}>
                                  <strong>{guru.nama}</strong>
                                  <small>{guru.mapel.join(", ")}</small>
                                </div>
                                {jumlahAktivitas(guru) ? (
                                  <span className={styles.activityBreakdown}>
                                    {guru.jumlahAsesmen} asesmen · {guru.jumlahTugas} tugas · {guru.jumlahMateri} materi
                                  </span>
                                ) : <span className={styles.noActivity}>Belum ada aktivitas</span>}
                              </li>
                            ))}
                          </ul>
                        ) : <p className={styles.noTeacher}>Belum ada guru yang ditugaskan ke kelas ini.</p>}
                      </details>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <EmptyStateFox />
                <h2>Belum ada kelas</h2>
                <p>Rekap akan tampil setelah kelas tersedia.</p>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
