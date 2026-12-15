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
  jenis: "jurusan",
  namaLembar: "Jurusan",
  header: "Nama Jurusan",
  panjangMaksimal: 60,
  hurufKapital: true,
};

export async function GET(request: NextRequest) {
  try {
    await wajibAdminSaja(request);
    const template = await buatTemplateImporNama(CONFIG);
    return responseFileExcel(template, "template-import-jurusan");
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "Template Excel jurusan tidak dapat dibuat." }, { status: 500 })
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
      ? await db.jurusanAkademik.createMany({
          data: hasilBaca.nama.map((nama) => ({ nama })),
          skipDuplicates: true,
        })
      : { count: 0 };
    const duplikatDilewati = hasilBaca.jumlahInput - hasilSimpan.count;

    return NextResponse.json({
      pesan: `${hasilSimpan.count} jurusan ditambahkan; ${duplikatDilewati} duplikat dilewati; ${hasilBaca.gagal.length} baris bermasalah.`,
      ditambahkan: hasilSimpan.count,
      duplikatDilewati,
      gagal: hasilBaca.gagal,
    });
  } catch (error) {
    return (
      tanganiErrorRbac(error) ??
      NextResponse.json({ pesan: "File Excel jurusan tidak dapat diproses." }, { status: 500 })
    );
  }
}
