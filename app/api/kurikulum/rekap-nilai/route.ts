import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { wajibKurikulum, tanganiErrorRbac } from "@/lib/rbac";

type Periode = "semua" | "30hari" | "semester1" | "semester2" | "rentang";

function kunci(kelasId: string, guruId: string) {
  return `${kelasId}:${guruId}`;
}

function bulatkan(nilai: number) {
  return Math.round(nilai * 100) / 100;
}

function tanggalISOValid(nilai: string | null): nilai is string {
  if (!nilai || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const tanggal = new Date(`${nilai}T00:00:00.000Z`);
  return !Number.isNaN(tanggal.getTime()) && tanggal.toISOString().slice(0, 10) === nilai;
}

function dalamPeriode(tanggal: Date, mulai: Date | null, akhirEksklusif: Date | null) {
  return (!mulai || tanggal >= mulai) && (!akhirEksklusif || tanggal < akhirEksklusif);
}

export async function GET(request: NextRequest) {
  try {
    await wajibKurikulum(request);

    const periodeMasuk = request.nextUrl.searchParams.get("periode");
    const periodeValid =
      !periodeMasuk ||
      ["semua", "30hari", "semester1", "semester2", "rentang"].includes(periodeMasuk);
    if (!periodeValid) {
      return NextResponse.json(
        { pesan: "Periode tidak valid." },
        { status: 400 }
      );
    }

    const periode: Periode = (periodeMasuk ?? "semua") as Periode;
    const memakaiRentangTanggal =
      periode === "semester1" || periode === "semester2" || periode === "rentang";
    const tanggalMulaiMasuk = request.nextUrl.searchParams.get("mulai");
    const tanggalAkhirMasuk = request.nextUrl.searchParams.get("akhir");
    let mulaiRentang: Date | null = null;
    let akhirRentang: Date | null = null;
    if (memakaiRentangTanggal) {
      if (!tanggalISOValid(tanggalMulaiMasuk) || !tanggalISOValid(tanggalAkhirMasuk)) {
        return NextResponse.json(
          { pesan: "Tanggal mulai dan akhir wajib diisi dengan format yang valid." },
          { status: 400 }
        );
      }

      if (tanggalMulaiMasuk > tanggalAkhirMasuk) {
        return NextResponse.json(
          { pesan: "Tanggal mulai tidak boleh melewati tanggal akhir." },
          { status: 400 }
        );
      }
      mulaiRentang = new Date(`${tanggalMulaiMasuk}T00:00:00.000Z`);
      akhirRentang = new Date(`${tanggalAkhirMasuk}T00:00:00.000Z`);
    }

    const mulaiPeriode = mulaiRentang ?? (periode === "30hari"
        ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        : null);
    const akhirPeriode = akhirRentang;
    const akhirEksklusif = akhirPeriode
      ? new Date(akhirPeriode.getTime() + 24 * 60 * 60 * 1000)
      : null;

    const daftarKelas = await db.kelas.findMany({
      orderBy: { judul: "asc" },
      select: {
        id: true,
        judul: true,
        guru: {
          select: {
            guru: { select: { id: true, nama: true } },
            mapel: { select: { nama: true } },
          },
        },
      },
    });

    const kelasIds = daftarKelas.map((kelas) => kelas.id);
    const filterWaktu = mulaiPeriode
      ? {
          gte: mulaiPeriode,
          ...(akhirEksklusif ? { lt: akhirEksklusif } : {}),
        }
      : undefined;

    const [daftarSubmission, asesmenKelas, daftarMateri, daftarTugasKelas] =
      await Promise.all([
        db.submissionAsesmen.findMany({
          where: {
            kelasId: { in: kelasIds },
            waktuSelesai: {
              not: null,
              ...(filterWaktu ?? {}),
            },
            nilai: { not: null },
          },
          select: {
            kelasId: true,
            siswaId: true,
            nilai: true,
            siswa: { select: { id: true, nama: true } },
          },
        }),
        db.asesmenKelas.findMany({
          where: { kelasId: { in: kelasIds } },
          select: {
            kelasId: true,
            asesmen: {
              select: { id: true, guruId: true, createdAt: true },
            },
          },
        }),
        db.materi.findMany({
          where: {
            kelasId: { in: kelasIds },
            ...(filterWaktu ? { createdAt: filterWaktu } : {}),
          },
          select: { kelasId: true, guruId: true },
        }),
        db.tugasKelas.findMany({
          where: {
            kelasId: { in: kelasIds },
            ...(filterWaktu ? { dikirimAt: filterWaktu } : {}),
          },
          select: {
            kelasId: true,
            tugas: { select: { guruId: true } },
          },
        }),
      ]);

    const nilaiPerSiswaKelas = new Map<
      string,
      { id: string; nama: string; jumlah: number; total: number }
    >();
    const nilaiPerKelas = new Map<string, { jumlah: number; total: number; siswa: Set<string> }>();

    for (const submission of daftarSubmission) {
      const nilai = submission.nilai;
      if (nilai === null) continue;

      const kunciSiswa = `${submission.kelasId}:${submission.siswaId}`;
      const nilaiSiswa = nilaiPerSiswaKelas.get(kunciSiswa) ?? {
        id: submission.siswa.id,
        nama: submission.siswa.nama,
        jumlah: 0,
        total: 0,
      };
      nilaiSiswa.jumlah += 1;
      nilaiSiswa.total += nilai;
      nilaiPerSiswaKelas.set(kunciSiswa, nilaiSiswa);

      const nilaiKelas = nilaiPerKelas.get(submission.kelasId) ?? {
        jumlah: 0,
        total: 0,
        siswa: new Set<string>(),
      };
      nilaiKelas.jumlah += 1;
      nilaiKelas.total += nilai;
      nilaiKelas.siswa.add(submission.siswaId);
      nilaiPerKelas.set(submission.kelasId, nilaiKelas);
    }

    const aktivitasGuru = new Map<
      string,
      { jumlahAsesmen: number; jumlahMateri: number; jumlahTugas: number }
    >();
    for (const kelas of daftarKelas) {
      for (const relasi of kelas.guru) {
        const kunciGuru = kunci(kelas.id, relasi.guru.id);
        if (!aktivitasGuru.has(kunciGuru)) {
          aktivitasGuru.set(kunciGuru, { jumlahAsesmen: 0, jumlahMateri: 0, jumlahTugas: 0 });
        }
      }
    }

    for (const relasi of asesmenKelas) {
      const metrik = aktivitasGuru.get(kunci(relasi.kelasId, relasi.asesmen.guruId));
      if (!metrik) continue;

      if (dalamPeriode(relasi.asesmen.createdAt, mulaiPeriode, akhirEksklusif)) {
        metrik.jumlahAsesmen += 1;
      }
    }

    for (const materi of daftarMateri) {
      const metrik = aktivitasGuru.get(kunci(materi.kelasId, materi.guruId));
      if (metrik) metrik.jumlahMateri += 1;
    }

    for (const tugas of daftarTugasKelas) {
      const metrik = aktivitasGuru.get(kunci(tugas.kelasId, tugas.tugas.guruId));
      if (metrik) metrik.jumlahTugas += 1;
    }

    const hasilKelas = daftarKelas.map((kelas) => {
      const ringkasanNilai = nilaiPerKelas.get(kelas.id);
      const siswaDenganNilai = Array.from(nilaiPerSiswaKelas.entries())
        .filter(([kunciSiswa]) => kunciSiswa.startsWith(`${kelas.id}:`))
        .map(([, siswa]) => ({
          id: siswa.id,
          nama: siswa.nama,
          rataRata: siswa.total / siswa.jumlah,
        }));

      const siswaTerurut = siswaDenganNilai.sort((a, b) => a.rataRata - b.rataRata || a.nama.localeCompare(b.nama, "id"));
      const guruUnik = new Map<string, { id: string; nama: string; mapel: Set<string> }>();
      for (const relasi of kelas.guru) {
        const guru = guruUnik.get(relasi.guru.id) ?? {
          id: relasi.guru.id,
          nama: relasi.guru.nama,
          mapel: new Set<string>(),
        };
        guru.mapel.add(relasi.mapel.nama);
        guruUnik.set(relasi.guru.id, guru);
      }
      const daftarGuru = Array.from(guruUnik.values()).map((guru) => ({
        id: guru.id,
        nama: guru.nama,
        mapel: Array.from(guru.mapel),
        ...(aktivitasGuru.get(kunci(kelas.id, guru.id)) ?? {
          jumlahAsesmen: 0,
          jumlahMateri: 0,
          jumlahTugas: 0,
        }),
      }));

      const rataRataNilaiKelas = ringkasanNilai
        ? ringkasanNilai.total / ringkasanNilai.jumlah
        : null;

      return {
        id: kelas.id,
        judul: kelas.judul,
        rataRataNilaiKelas: rataRataNilaiKelas === null ? null : bulatkan(rataRataNilaiKelas),
        totalSiswaMengerjakan: ringkasanNilai?.siswa.size ?? 0,
        siswaTertinggi: siswaTerurut.length
          ? { ...siswaTerurut[siswaTerurut.length - 1], rataRata: bulatkan(siswaTerurut[siswaTerurut.length - 1].rataRata) }
          : null,
        siswaTerendah: siswaTerurut.length
          ? { ...siswaTerurut[0], rataRata: bulatkan(siswaTerurut[0].rataRata) }
          : null,
        guru: daftarGuru,
      };
    }).sort((a, b) => {
      if (a.rataRataNilaiKelas === null) return b.rataRataNilaiKelas === null ? a.judul.localeCompare(b.judul, "id") : 1;
      if (b.rataRataNilaiKelas === null) return -1;
      return b.rataRataNilaiKelas - a.rataRataNilaiKelas || a.judul.localeCompare(b.judul, "id");
    });

    const kelasDenganNilai = hasilKelas.filter((kelas) => kelas.rataRataNilaiKelas !== null);
    const kelasNilaiTertinggi = kelasDenganNilai[0];
    const kelasNilaiTerendah = kelasDenganNilai[kelasDenganNilai.length - 1];
    const ringkasKelas = (kelas: (typeof hasilKelas)[number] | undefined) => {
      if (!kelas || kelas.rataRataNilaiKelas === null) return null;
      return {
        id: kelas.id,
        judul: kelas.judul,
        rataRata: kelas.rataRataNilaiKelas,
      };
    };

    return NextResponse.json({
      data: {
        periode,
        kelas: hasilKelas,
        ringkasan: {
          kelasNilaiTertinggi: ringkasKelas(kelasNilaiTertinggi),
          kelasNilaiTerendah: ringkasKelas(kelasNilaiTerendah),
        },
      },
    });
  } catch (error) {
    console.error("Gagal memuat rekap nilai kurikulum:", error);
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server" }, { status: 500 })
    );
  }
}