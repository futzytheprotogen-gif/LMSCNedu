ALTER TABLE `pengumuman` ADD COLUMN `mapelId` VARCHAR(191) NULL;
CREATE INDEX `pengumuman_mapelId_idx` ON `pengumuman` (`mapelId`);
ALTER TABLE `pengumuman`
  ADD CONSTRAINT `pengumuman_mapelId_fkey`
  FOREIGN KEY (`mapelId`) REFERENCES `mata_pelajaran` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `materi` ADD COLUMN `mapelId` VARCHAR(191) NULL;
CREATE INDEX `materi_mapelId_idx` ON `materi` (`mapelId`);
ALTER TABLE `materi`
  ADD CONSTRAINT `materi_mapelId_fkey`
  FOREIGN KEY (`mapelId`) REFERENCES `mata_pelajaran` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `tugas` ADD COLUMN `mapelId` VARCHAR(191) NULL;
CREATE INDEX `tugas_mapelId_idx` ON `tugas` (`mapelId`);
ALTER TABLE `tugas`
  ADD CONSTRAINT `tugas_mapelId_fkey`
  FOREIGN KEY (`mapelId`) REFERENCES `mata_pelajaran` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
