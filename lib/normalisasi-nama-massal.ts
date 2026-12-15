export const MAKS_ENTRI_MASSAL = 200;

type HasilNormalisasiNama =
  | { valid: true; nama: string[]; jumlahInput: number }
  | { valid: false; pesan: string };

export function normalisasiNamaMassal(
  input: unknown,
  label: string,
  panjangMaksimal: number,
  hurufKapital = false
): HasilNormalisasiNama {
  const baris: unknown[] | null =
    typeof input === "string"
      ? input.split(/\r?\n/)
      : Array.isArray(input)
        ? input
        : null;

  if (!baris || !baris.every((item): item is string => typeof item === "string")) {
    return { valid: false, pesan: `Daftar ${label.toLowerCase()} tidak valid.` };
  }

  const namaTerisi = baris
    .map((nama) => nama.trim())
    .filter(Boolean);

  if (namaTerisi.length === 0) {
    return { valid: false, pesan: `Minimal satu ${label.toLowerCase()} wajib diisi.` };
  }
  if (namaTerisi.length > MAKS_ENTRI_MASSAL) {
    return {
      valid: false,
      pesan: `Maksimal ${MAKS_ENTRI_MASSAL} ${label.toLowerCase()} per sekali simpan.`,
    };
  }
  if (namaTerisi.some((nama) => nama.length > panjangMaksimal)) {
    return {
      valid: false,
      pesan: `Setiap ${label.toLowerCase()} maksimal ${panjangMaksimal} karakter.`,
    };
  }

  const namaNormal = namaTerisi.map((nama) =>
    hurufKapital ? nama.toUpperCase() : nama
  );
  const namaUnik = [
    ...new Map(namaNormal.map((nama) => [nama.toLowerCase(), nama])).values(),
  ];

  return {
    valid: true,
    nama: namaUnik,
    jumlahInput: namaTerisi.length,
  };
}
