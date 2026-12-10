import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { wajibGuru, tanganiErrorRbac } from "@/lib/rbac";

// GET /api/tugas — semua tugas milik guru yang login, lengkap sama
// daftar kelas tujuan (kalau ada). Guru sendiri yang misahin
// "Hari Ini" vs "Riwayat" di frontend berdasarkan createdAt.
export async function GET(request: NextRequest) {
  try {
    const sesi = await wajibGuru(request);

    const daftarTugas = await db.tugas.findMany({
      where: { guruId: sesi.userId },
      orderBy: { createdAt: "desc" },
      include: {
        mapel: { select: { id: true, nama: true } },
        kelasTujuan: { include: { kelas: { select: { id: true, judul: true } } } },
      },
    });

    return NextResponse.json({
      data: daftarTugas.map((t) => ({
        id: t.id,
        mapel: t.mapel,
        judul: t.judul,
        deskripsi: t.deskripsi,
        tipeLampiran: t.tipeLampiran,
        lampiran: t.lampiran,
        deadlineAt: t.deadlineAt,
        susulanAktif: t.susulanAktif,
        deadlineSusulan: t.deadlineSusulan,
        createdAt: t.createdAt,
        kelasTujuan: t.kelasTujuan.map((kt) => kt.kelas),
      })),
    });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server" }, { status: 500 })
    );
  }
}

// POST /api/tugas — Body: { judul, deskripsi, tipeLampiran?: "PDF"|"LINK",
//   lampiran?: string, kelasIds?: string[] }
// kelasIds opsional — kalau kosong, tugas kesimpen sebagai draft
// (belum kekirim ke kelas manapun, siswa belum lihat apa-apa)
interface BodyBuatTugas {
  mapelId?: string;
  judul?: string;
  deskripsi?: string;
  tipeLampiran?: "PDF" | "LINK";
  lampiran?: string;
  kelasIds?: string[];
  deadlineAt?: string | null;
  susulanAktif?: boolean;
  deadlineSusulan?: string | null;
}

function bacaTanggal(value: string | null | undefined) {
  if (value === undefined || value === null || value === "") return null;
  const tanggal = new Date(value);
  return Number.isNaN(tanggal.getTime()) ? undefined : tanggal;
}

export async function POST(request: NextRequest) {
  try {
    const sesi = await wajibGuru(request);

    const body: BodyBuatTugas = await request.json().catch(() => ({}));
    const {
      judul,
      deskripsi,
      mapelId,
      tipeLampiran,
      lampiran,
      kelasIds,
      deadlineAt: deadlineInput,
      susulanAktif: susulanInput,
      deadlineSusulan: deadlineSusulanInput,
    } = body;

    if (!judul?.trim() || !deskripsi?.trim() || typeof mapelId !== "string" || !mapelId) {
      return NextResponse.json(
        { pesan: "mapelId, judul, dan deskripsi wajib diisi" },
        { status: 400 }
      );
    }
    if (kelasIds !== undefined && (!Array.isArray(kelasIds) || kelasIds.some((id) => typeof id !== "string"))) {
      return NextResponse.json({ pesan: "Daftar kelas tidak valid." }, { status: 400 });
    }
    const kelasIdsUnik = Array.from(new Set(kelasIds ?? []));

    const mapelDiampu = await db.guruMapel.findFirst({
      where: { guruId: sesi.userId, mapelId },
    });
    if (!mapelDiampu) {
      return NextResponse.json({ pesan: "Kamu tidak mengampu mapel tersebut." }, { status: 403 });
    }
    if (susulanInput !== undefined && typeof susulanInput !== "boolean") {
      return NextResponse.json({ pesan: "Pengaturan deadline susulan tidak valid." }, { status: 400 });
    }

    const deadlineAt = bacaTanggal(deadlineInput);
    const deadlineSusulan = bacaTanggal(deadlineSusulanInput);
    const susulanAktif = susulanInput ?? false;
    if (deadlineAt === undefined || deadlineSusulan === undefined) {
      return NextResponse.json({ pesan: "Format deadline tidak valid." }, { status: 400 });
    }
    if (
      susulanAktif &&
      (!deadlineAt || !deadlineSusulan || deadlineSusulan <= deadlineAt)
    ) {
      return NextResponse.json(
        { pesan: "Deadline susulan harus diisi dan berada setelah deadline utama." },
        { status: 400 }
      );
    }

    // Kalau langsung kirim ke kelas pas dibuat, pastikan guru beneran
    // ngajar di semua kelas yang dipilih
    if (kelasIdsUnik.length) {
      const jumlahKelasValid = await db.kelasGuru.count({
        where: { guruId: sesi.userId, mapelId, kelasId: { in: kelasIdsUnik } },
      });
      if (jumlahKelasValid !== kelasIdsUnik.length) {
        return NextResponse.json(
          { pesan: "Kamu tidak mengajar mapel ini di semua kelas yang dipilih" },
          { status: 403 }
        );
      }
    }

    const tugasBaru = await db.tugas.create({
      data: {
        judul: judul.trim(),
        deskripsi: deskripsi.trim(),
        mapelId,
        tipeLampiran: tipeLampiran ?? null,
        lampiran: lampiran || null,
        deadlineAt,
        susulanAktif,
        deadlineSusulan: susulanAktif ? deadlineSusulan : null,
        guruId: sesi.userId,
        kelasTujuan: kelasIdsUnik.length
          ? { create: kelasIdsUnik.map((kelasId) => ({ kelasId })) }
          : undefined,
      },
    });

    return NextResponse.json({ data: tugasBaru }, { status: 201 });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server" }, { status: 500 })
    );
  }
}