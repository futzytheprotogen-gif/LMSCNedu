import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { wajibAdminTier, wajibAdminSaja, tanganiErrorRbac } from "@/lib/rbac";

// ------------------------------------------------------------
// GET /api/kelas — daftar semua kelas (buat tab "Buat Kelas" Admin,
// dan tab "Kelas" read-only Kepsek/Kurikulum)
// ------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    const sesi = await wajibAdminTier(request);

    const daftarKelas = await db.kelas.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { siswa: true } },
      },
    });

    return NextResponse.json({
      data: daftarKelas.map((kelas) => ({
        id: kelas.id,
        judul: kelas.judul,
        deskripsi: kelas.deskripsi,
        ...(["ADMIN", "MASTER_ADMIN"].includes(sesi.role)
          ? { rombelId: kelas.rombelId }
          : {}),
        jumlahSiswa: kelas._count.siswa,
        createdAt: kelas.createdAt,
      })),
    });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server" }, { status: 500 })
    );
  }
}

// ------------------------------------------------------------
// POST /api/kelas — buat kelas baru (Admin saja)
// Body manual: { judul: string, deskripsi?: string }
// Body rombel: { rombelIds: string[] }
// ------------------------------------------------------------

interface BodyBuatKelas {
  rombelIds?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    await wajibAdminSaja(request);

    let input: unknown;
    try {
      input = await request.json();
    } catch {
      return NextResponse.json({ pesan: "Body request tidak valid" }, { status: 400 });
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json({ pesan: "Body request tidak valid" }, { status: 400 });
    }
    const body = input as BodyBuatKelas;

    const inputRombelIds = body.rombelIds;
    if (!Array.isArray(inputRombelIds)) {
      return NextResponse.json(
        { pesan: "Pilih rombel yang ingin dibuatkan kelas." },
        { status: 400 }
      );
    }

    const validRombelIds = inputRombelIds.filter(
      (id: unknown): id is string => typeof id === "string" && Boolean(id.trim())
    );
    if (validRombelIds.length !== inputRombelIds.length) {
      return NextResponse.json({ pesan: "Daftar rombel tidak valid." }, { status: 400 });
    }

    const rombelIds = Array.from(new Set(validRombelIds.map((id) => id.trim())));
    if (rombelIds.length === 0) {
      return NextResponse.json({ pesan: "Pilih minimal satu rombel." }, { status: 400 });
    }

    const hasil = await db.$transaction(async (tx) => {
      const [rombel, kelasSaatIni, semuaKode, siswa] = await Promise.all([
        tx.rombelAkademik.findMany({
          where: { id: { in: rombelIds } },
          select: { id: true, label: true },
        }),
        tx.kelas.findMany({
          where: { rombelId: { in: rombelIds } },
          select: { id: true, rombelId: true },
        }),
        tx.kelas.findMany({ select: { kodeKelas: true } }),
        tx.siswa.findMany({
          where: { rombelId: { in: rombelIds } },
          select: { id: true, rombelId: true },
        }),
      ]);
      if (rombel.length !== rombelIds.length) {
        return { rombelTidakValid: true as const };
      }

      const rombelTerhubung = new Set(kelasSaatIni.map((kelas) => kelas.rombelId));
      const kodeYangAda = new Set(semuaKode.map((kelas) => kelas.kodeKelas));
      const kelasBaru: { judul: string; kodeKelas: string; rombelId: string }[] = [];

      for (const item of rombel) {
        if (rombelTerhubung.has(item.id)) continue;
        kelasBaru.push({
          judul: item.label,
          kodeKelas: buatKodeKelasBaru(kodeYangAda),
          rombelId: item.id,
        });
      }

      if (kelasBaru.length > 0) {
        await tx.kelas.createMany({ data: kelasBaru });
      }

      const kelasTerpilih = await tx.kelas.findMany({
        where: { rombelId: { in: rombelIds } },
        select: { id: true, rombelId: true },
      });
      const idKelasPerRombel = new Map(
        kelasTerpilih.map((kelas) => [kelas.rombelId, kelas.id])
      );
      const keanggotaan = siswa.flatMap((item) => {
        const kelasId = idKelasPerRombel.get(item.rombelId);
        return kelasId ? [{ kelasId, siswaId: item.id }] : [];
      });
      const anggotaDitambahkan = keanggotaan.length > 0
        ? await tx.kelasSiswa.createMany({ data: keanggotaan, skipDuplicates: true })
        : { count: 0 };

      return {
        rombelTidakValid: false as const,
        rombelDiproses: rombel.length,
        kelasDibuat: kelasBaru.length,
        siswaDitambahkan: anggotaDitambahkan.count,
        rombelDilewati: rombel.length - kelasBaru.length,
      };
    }, { timeout: 30000 });

    if (hasil.rombelTidakValid) {
      return NextResponse.json({ pesan: "Satu atau lebih rombel tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ data: hasil }, { status: 201 });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server" }, { status: 500 })
    );
  }
}

// ------------------------------------------------------------
// Kode kelas 8 karakter hex (mis. "A3F9C102"), dipakai buat link
// undangan. Dicek unik dulu ke db sebelum dipakai (kans tabrakan
// sangat kecil, tapi tetap dijaga).
// ------------------------------------------------------------

function buatKodeKelasBaru(kodeYangAda: Set<string>): string {
  for (let percobaan = 0; percobaan < 5; percobaan++) {
    const kode = randomBytes(4).toString("hex").toUpperCase();
    if (!kodeYangAda.has(kode)) {
      kodeYangAda.add(kode);
      return kode;
    }
  }
  throw new Error("Gagal generate kode kelas unik, coba lagi");
}
