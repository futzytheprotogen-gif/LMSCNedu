import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tanganiErrorRbac, wajibAdminSaja } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  try {
    await wajibAdminSaja(request);

    const rombel = await db.rombelAkademik.findMany({
      orderBy: [{ angkatan: "asc" }, { jurusan: { nama: "asc" } }, { variasi: "asc" }],
      include: {
        _count: { select: { siswa: true } },
        kelasPembelajaran: { select: { id: true } },
      },
    });

    return NextResponse.json({
      data: rombel.map((item) => ({
        id: item.id,
        label: item.label,
        jumlahSiswa: item._count.siswa,
        kelasId: item.kelasPembelajaran?.id ?? null,
      })),
    });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Terjadi kesalahan di server." }, { status: 500 })
    );
  }
}
