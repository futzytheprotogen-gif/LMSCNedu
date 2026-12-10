import type { Prisma } from "@prisma/client";

export async function sinkronkanAnggotaKelasRombel(
  tx: Prisma.TransactionClient,
  siswaId: string,
  rombelLamaId: string | null,
  rombelBaruId: string | null
) {
  if (rombelLamaId === rombelBaruId) return;

  const rombelIds = Array.from(
    new Set([rombelLamaId, rombelBaruId].filter((id): id is string => id !== null))
  );
  if (rombelIds.length === 0) return;

  const kelasRombel = await tx.kelas.findMany({
    where: { rombelId: { in: rombelIds } },
    select: { id: true, rombelId: true },
  });
  const kelasLama = kelasRombel.find((kelas) => kelas.rombelId === rombelLamaId);
  const kelasBaru = kelasRombel.find((kelas) => kelas.rombelId === rombelBaruId);

  if (kelasLama) {
    await tx.kelasSiswa.deleteMany({
      where: { kelasId: kelasLama.id, siswaId },
    });
  }
  if (kelasBaru) {
    await tx.kelasSiswa.createMany({
      data: [{ kelasId: kelasBaru.id, siswaId }],
      skipDuplicates: true,
    });
  }
}
