import ExcelJS from "exceljs";
import { MAKS_ENTRI_MASSAL, normalisasiNamaMassal } from "./normalisasi-nama-massal";

export interface KonfigurasiImporNama {
  jenis: "jurusan" | "mapel";
  namaLembar: string;
  header: string;
  panjangMaksimal: number;
  hurufKapital?: boolean;
}

interface BarisGagal {
  baris: number;
  pesan: string;
}

type HasilBacaExcel =
  | {
      valid: true;
      nama: string[];
      jumlahInput: number;
      gagal: BarisGagal[];
    }
  | { valid: false; pesan: string };

const BATAS_UKURAN_FILE = 5 * 1024 * 1024;

function normalisasiHeader(value: string) {
  return value.trim().toLocaleLowerCase("id-ID");
}

export async function buatTemplateImporNama(
  config: KonfigurasiImporNama
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(config.namaLembar);
  sheet.columns = [{ header: config.header, width: 40 }];
  sheet.getRow(1).font = { bold: true };

  const petunjuk = workbook.addWorksheet("Petunjuk");
  petunjuk.addRows([
    ["Kolom", "Ketentuan"],
    [config.header, `Isi satu nama per baris, maksimal ${config.panjangMaksimal} karakter.`],
    ["Batas impor", `Maksimal ${MAKS_ENTRI_MASSAL} baris data per file .xlsx.`],
    ["Duplikat", "Nama yang sudah terdaftar atau berulang dalam file akan dilewati."],
  ]);
  petunjuk.columns = [{ width: 24 }, { width: 88 }];
  petunjuk.getRow(1).font = { bold: true };

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

export async function bacaFileImporNama(
  file: FormDataEntryValue | null,
  config: KonfigurasiImporNama
): Promise<HasilBacaExcel> {
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx")) {
    return { valid: false, pesan: "Pilih file Excel berformat .xlsx." };
  }
  if (file.size === 0 || file.size > BATAS_UKURAN_FILE) {
    return { valid: false, pesan: "Ukuran file harus lebih dari 0 dan maksimal 5 MB." };
  }

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    return { valid: false, pesan: "File Excel tidak dapat dibaca." };
  }

  const sheet = workbook.getWorksheet(config.namaLembar);
  if (!sheet) {
    return {
      valid: false,
      pesan: `File harus memiliki sheet "${config.namaLembar}". Gunakan template yang disediakan.`,
    };
  }
  if (normalisasiHeader(sheet.getCell(1, 1).text) !== normalisasiHeader(config.header)) {
    return {
      valid: false,
      pesan: `Header sheet "${config.namaLembar}" harus "${config.header}".`,
    };
  }

  const nama: string[] = [];
  const gagal: BarisGagal[] = [];
  let jumlahBaris = 0;
  sheet.eachRow((row, nomorBaris) => {
    if (nomorBaris === 1) return;

    const isi = row.getCell(1).text.trim();
    if (!isi) return;
    jumlahBaris += 1;

    if (isi.length > config.panjangMaksimal) {
      gagal.push({
        baris: nomorBaris,
        pesan: `Nama maksimal ${config.panjangMaksimal} karakter.`,
      });
      return;
    }

    nama.push(isi);
  });

  if (jumlahBaris > MAKS_ENTRI_MASSAL) {
    return {
      valid: false,
      pesan: `Maksimal ${MAKS_ENTRI_MASSAL} baris data dapat diimpor dalam satu file.`,
    };
  }
  if (jumlahBaris === 0) {
    return { valid: false, pesan: "File Excel belum memiliki baris data." };
  }

  const normalisasi = nama.length > 0
    ? normalisasiNamaMassal(
        nama,
        config.jenis,
        config.panjangMaksimal,
        config.hurufKapital
      )
    : { valid: true as const, nama: [], jumlahInput: 0 };
  if (!normalisasi.valid) {
    return { valid: false, pesan: normalisasi.pesan };
  }

  return {
    valid: true,
    nama: normalisasi.nama,
    jumlahInput: normalisasi.jumlahInput,
    gagal,
  };
}
