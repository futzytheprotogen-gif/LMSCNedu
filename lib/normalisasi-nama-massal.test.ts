import assert from "node:assert/strict";
import { test } from "node:test";
import { normalisasiNamaMassal } from "./normalisasi-nama-massal";

test("normalizes line-separated names and skips case-insensitive duplicates", () => {
  const result = normalisasiNamaMassal(
    " PPLG \nTJKT\npplg\n\n",
    "jurusan",
    60,
    true
  );

  assert.deepEqual(result, {
    valid: true,
    nama: ["PPLG", "TJKT"],
    jumlahInput: 3,
  });
});

test("rejects batches above 200 entries", () => {
  const result = normalisasiNamaMassal(
    Array.from({ length: 201 }, (_, index) => `Mapel ${index + 1}`),
    "mata pelajaran",
    100
  );

  assert.deepEqual(result, {
    valid: false,
    pesan: "Maksimal 200 mata pelajaran per sekali simpan.",
  });
});

test("rejects names longer than the entity limit", () => {
  const result = normalisasiNamaMassal("X".repeat(101), "mata pelajaran", 100);

  assert.deepEqual(result, {
    valid: false,
    pesan: "Setiap mata pelajaran maksimal 100 karakter.",
  });
});
