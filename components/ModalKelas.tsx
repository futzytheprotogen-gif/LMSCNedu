"use client";

import styles from "./ModalKelas.module.css";

type Props = {
  terbuka: boolean;
  sedangProses: boolean;
  pesanError: string | null;
  rombel: {
    id: string;
    label: string;
    jumlahSiswa: number;
    kelasId: string | null;
    dipilih: boolean;
  }[];
  onTutup: () => void;
  onSubmit: () => void;
  onToggleRombel: (id: string) => void;
  onToggleSemuaRombel: (dipilih: boolean) => void;
};

export default function ModalKelas({
  terbuka,
  sedangProses,
  pesanError,
  rombel,
  onTutup,
  onSubmit,
  onToggleRombel,
  onToggleSemuaRombel,
}: Props) {
  if (!terbuka) return null;

  const rombelTerpilih = rombel.filter((item) => item.dipilih && !item.kelasId).length;
  const semuaRombelTerpilih = rombel.every((item) => item.kelasId || item.dipilih);

  return (
    <div className={styles.overlay} onMouseDown={onTutup}>
      <div
        className={styles.modal}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.iconWrapper}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M9 7h7" />
                <path d="M9 10h5" />
              </svg>
            </div>
            <div>
              <h2 className={styles.title}>Tambah Kelas dari Rombel</h2>
              <p className={styles.subtitle}>
                Pilih rombel untuk membuat kelas pembelajaran
              </p>
            </div>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onTutup}
            aria-label="Tutup"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 6l12 12" />
              <path d="M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className={styles.divider} />

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <div className={styles.body}>
            <div className={styles.sectionLabel}>PILIH ROMBEL</div>
            <p className={styles.bulkDescription}>
              Siswa di dalam rombel akan otomatis dimasukkan ke kelasnya.
              Rombel yang sudah memiliki kelas tidak bisa dipilih lagi.
            </p>

            <div className={styles.rombelSelectionActions}>
              <span>{rombelTerpilih} dipilih</span>
              <div>
                <button
                  type="button"
                  onClick={() => onToggleSemuaRombel(true)}
                  disabled={semuaRombelTerpilih || !rombel.some((item) => !item.kelasId)}
                >
                  Pilih semua
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSemuaRombel(false)}
                  disabled={!rombel.some((item) => item.dipilih)}
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className={styles.rombelList}>
              {rombel.length === 0 ? (
                <p className={styles.helper}>Belum ada data rombel.</p>
              ) : (
                rombel.map((item) => (
                  <label className={styles.rombelItem} key={item.id}>
                    <input
                      type="checkbox"
                      checked={item.dipilih}
                      disabled={Boolean(item.kelasId)}
                      onChange={() => onToggleRombel(item.id)}
                      aria-label={`Pilih rombel ${item.label}`}
                    />
                    <span className={styles.rombelLabel}>
                      <strong>{item.label}</strong>
                      <small>{item.jumlahSiswa} siswa</small>
                    </span>
                    <small className={styles.rombelStatus}>
                      {item.kelasId ? "Kelas sudah ada" : "Akan dibuat"}
                    </small>
                  </label>
                ))
              )}
            </div>

            <p className={styles.helper}>
              {rombelTerpilih} kelas baru akan dibuat.
            </p>

            {pesanError && (
              <div className={styles.errorBox} role="alert">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v5" />
                  <path d="M12 16h.01" />
                </svg>
                <span>{pesanError}</span>
              </div>
            )}
          </div>

          <div className={styles.footer}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onTutup}
              disabled={sedangProses}
            >
              Batal
            </button>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={sedangProses || rombelTerpilih === 0}
            >
              {sedangProses ? (
                <>
                  <span className={styles.spinner} />
                  Membuat kelas...
                </>
              ) : (
                <>
                  <span>+</span>
                  Buat {rombelTerpilih} Kelas
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
