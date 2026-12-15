import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import {
  bacaFileImporNama,
  type KonfigurasiImporNama,
} from "./impor-excel-nama";

const config: KonfigurasiImporNama = {
  jenis: "jurusan",
  namaLembar: "Jurusan",
  header: "Nama Jurusan",
  panjangMaksimal: 60,
  hurufKapital: true,
};

async function fileExcelJurusan(nama: string[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Jurusan");
  sheet.addRow([config.header]);
  nama.forEach((value) => sheet.addRow([value]));
  const buffer = await workbook.xlsx.writeBuffer();
  return new File([new Uint8Array(buffer)], "jurusan.xlsx");
}

test("reads names from the requested Excel sheet and reports invalid rows", async () => {
  const file = await fileExcelJurusan(["PPLG", "pplg", "X".repeat(61)]);
  const result = await bacaFileImporNama(file, config);

  assert.deepEqual(result, {
    valid: true,
    nama: ["PPLG"],
    jumlahInput: 2,
    gagal: [{ baris: 4, pesan: "Nama maksimal 60 karakter." }],
  });
});

test("rejects Excel files without the expected sheet", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Mapel");
  sheet.addRow(["Nama Mata Pelajaran"]);
  sheet.addRow(["Matematika"]);
  const buffer = await workbook.xlsx.writeBuffer();
  const file = new File([new Uint8Array(buffer)], "mapel.xlsx");

  assert.deepEqual(await bacaFileImporNama(file, config), {
    valid: false,
    pesan: 'File harus memiliki sheet "Jurusan". Gunakan template yang disediakan.',
  });
});

test("rejects more than 200 nonempty rows in one Excel file", async () => {
  const file = await fileExcelJurusan(
    Array.from({ length: 201 }, (_, index) => `Jurusan ${index + 1}`)
  );

  assert.deepEqual(await bacaFileImporNama(file, config), {
    valid: false,
    pesan: "Maksimal 200 baris data dapat diimpor dalam satu file.",
  });
});
