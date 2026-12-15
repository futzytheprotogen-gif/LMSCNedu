import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { responseFileExcel } from "@/lib/excel";
import {
  bacaFileImporNama,
  buatTemplateImporNama,
  type KonfigurasiImporNama,
} from "@/lib/impor-excel-nama";
import { tanganiErrorRbac, wajibAdminSaja } from "@/lib/rbac";

export const runtime = "nodejs";

const CONFIG: KonfigurasiImporNama = {
  jenis: "mapel",
  namaLembar: "Mapel",
  header: "Nama Mata Pelajaran",
  panjangMaksimal: 100,
};

export async function GET(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const template = await buatTemplateImporNama(CONFIG);
    return responseFileExcel(template, "template-import-mapel");
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Template Excel mata pelajaran tidak dapat dibuat." }, { status: 500 })
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const formData = await request.formData();
    const hasilBaca = await bacaFileImporNama(formData.get("file"), CONFIG);
    if (!hasilBaca.valid) {
      return NextResponse.json({ pesan: hasilBaca.pesan }, { status: 400 });
    }

    const hasilSimpan = hasilBaca.nama.length > 0
      ? await db.mataPelajaran.createMany({
          data: hasilBaca.nama.map((nama) => ({ nama })),
          skipDuplicates: true,
        })
      : { count: 0 };
    const duplikatDilewati = hasilBaca.jumlahInput - hasilSimpan.count;

    return NextResponse.json({
      pesan: `${hasilSimpan.count} mapel ditambahkan; ${duplikatDilewati} duplikat dilewati; ${hasilBaca.gagal.length} baris bermasalah.`,
      ditambahkan: hasilSimpan.count,
      duplikatDilewati,
      gagal: hasilBaca.gagal,
    });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "File Excel mata pelajaran tidak dapat diproses." }, { status: 500 })
    );
  }
}
