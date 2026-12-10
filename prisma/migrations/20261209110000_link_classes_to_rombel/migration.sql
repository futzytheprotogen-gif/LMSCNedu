ALTER TABLE `kelas`
    ADD COLUMN `rombelId` VARCHAR(191) NULL;

UPDATE `kelas` AS `kelas`
JOIN (
    SELECT MIN(`id`) AS `kelasId`, LOWER(TRIM(`judul`)) AS `judulNormal`
    FROM `kelas`
    GROUP BY LOWER(TRIM(`judul`))
    HAVING COUNT(*) = 1
) AS `kelas_unik` ON `kelas_unik`.`kelasId` = `kelas`.`id`
JOIN `rombel_akademik` AS `rombel`
    ON LOWER(TRIM(`rombel`.`label`)) = `kelas_unik`.`judulNormal`
SET `kelas`.`rombelId` = `rombel`.`id`
WHERE `kelas`.`rombelId` IS NULL;

CREATE UNIQUE INDEX `kelas_rombelId_key` ON `kelas` (`rombelId`);

ALTER TABLE `kelas`
    ADD CONSTRAINT `kelas_rombelId_fkey`
        FOREIGN KEY (`rombelId`) REFERENCES `rombel_akademik` (`id`)
        ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT IGNORE INTO `kelas_siswa` (`kelasId`, `siswaId`)
SELECT `kelas`.`id`, `siswa`.`id`
FROM `kelas`
JOIN `siswa` ON `siswa`.`rombelId` = `kelas`.`rombelId`
WHERE `kelas`.`rombelId` IS NOT NULL;
