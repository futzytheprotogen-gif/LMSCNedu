import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tanganiErrorRbac, wajibAdminSaja } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || !("nama" in body) || typeof body.nama !== "string") {
      return NextResponse.json({ pesan: "Nama jurusan wajib diisi." }, { status: 400 });
    }

    const nama = body.nama.trim().toUpperCase();
    if (!nama || nama.length > 60) {
      return NextResponse.json({ pesan: "Nama jurusan harus berisi 1–60 karakter." }, { status: 400 });
    }

    const jurusan = await db.jurusanAkademik.create({ data: { nama } });
    return NextResponse.json({ data: jurusan }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ pesan: "Jurusan tersebut sudah terdaftar." }, { status: 409 });
    }
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Jurusan gagal ditambahkan." }, { status: 500 })
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const body: unknown = await request.json().catch(() => null);
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      !("id" in body) ||
      typeof body.id !== "string" ||
      !("nama" in body) ||
      typeof body.nama !== "string"
    ) {
      return NextResponse.json({ pesan: "ID dan nama jurusan wajib diisi." }, { status: 400 });
    }

    const id = body.id.trim();
    const nama = body.nama.trim().toUpperCase();
    if (!id || !nama || nama.length > 60) {
      return NextResponse.json(
        { pesan: "Nama jurusan harus berisi 1–60 karakter." },
        { status: 400 }
      );
    }

    const dataJurusan = await db.jurusanAkademik.findUnique({
      where: { id },
      select: {
        id: true,
        rombel: {
          select: {
            id: true,
            jenjang: true,
            angkatan: true,
            variasi: true,
            kelasPembelajaran: { select: { id: true } },
          },
        },
      },
    });
    if (!dataJurusan) {
      return NextResponse.json({ pesan: "Jurusan tidak ditemukan." }, { status: 404 });
    }

    const perubahanLabel = dataJurusan.rombel.map((rombel) => ({
      id: rombel.id,
      kelasId: rombel.kelasPembelajaran?.id ?? null,
      label: rombel.angkatan === null
        ? rombel.jenjang
        : [rombel.angkatan, nama, rombel.variasi].filter(Boolean).join(" "),
    }));
    const labelBaru = perubahanLabel.map((rombel) => rombel.label);
    if (new Set(labelBaru).size !== labelBaru.length) {
      return NextResponse.json(
        { pesan: "Nama jurusan akan membuat nama rombel duplikat." },
        { status: 409 }
      );
    }
    if (labelBaru.length > 0) {
      const rombelKonflik = await db.rombelAkademik.findMany({
        where: {
          label: { in: labelBaru },
          OR: [{ jurusanId: { not: id } }, { jurusanId: null }],
        },
        select: { label: true },
      });
      if (rombelKonflik.length > 0) {
        return NextResponse.json(
          {
            pesan: `Nama jurusan akan bentrok dengan rombel ${rombelKonflik[0].label}.`,
          },
          { status: 409 }
        );
      }
    }

    const jurusan = await db.$transaction(async (tx) => {
      const diperbarui = await tx.jurusanAkademik.update({
        where: { id },
        data: { nama },
        select: { id: true, nama: true },
      });
      for (const rombel of perubahanLabel) {
        await tx.rombelAkademik.update({
          where: { id: rombel.id },
          data: { label: rombel.label },
        });
        if (rombel.kelasId) {
          await tx.kelas.update({
            where: { id: rombel.kelasId },
            data: { judul: rombel.label },
          });
        }
      }
      return diperbarui;
    });
    return NextResponse.json({
      data: jurusan,
      pesan: `Jurusan ${nama} berhasil diperbarui; nama ${perubahanLabel.length} rombel ikut disesuaikan.`,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { pesan: "Nama jurusan atau rombel tersebut sudah terdaftar." },
          { status: 409 }
        );
      }
      if (error.code === "P2025") {
        return NextResponse.json({ pesan: "Jurusan tidak ditemukan." }, { status: 404 });
      }
    }
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Jurusan gagal diperbarui." }, { status: 500 })
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ pesan: "ID jurusan wajib disertakan." }, { status: 400 });
    }

    const jurusan = await db.jurusanAkademik.findUnique({
      where: { id },
      include: { _count: { select: { rombel: true } } },
    });
    if (!jurusan) {
      return NextResponse.json({ pesan: "Jurusan tidak ditemukan." }, { status: 404 });
    }
    if (jurusan._count.rombel > 0) {
      return NextResponse.json(
        { pesan: `Jurusan ${jurusan.nama} masih digunakan oleh ${jurusan._count.rombel} rombel.` },
        { status: 409 }
      );
    }

    await db.jurusanAkademik.delete({ where: { id } });
    return NextResponse.json({ pesan: `Jurusan ${jurusan.nama} berhasil dihapus.` });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Jurusan gagal dihapus." }, { status: 500 })
    );
  }
}
