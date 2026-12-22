-- Upload metadata: store the URL returned by POST /api/v1/uploads.
ALTER TABLE `ActivityPhoto` ADD COLUMN `url` VARCHAR(500) NULL;
ALTER TABLE `Renungan` ADD COLUMN `imageUrl` VARCHAR(500) NULL;

-- Offline-first sync: idempotency ledger per account + global revision cursor.
CREATE TABLE `SyncOperation` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `entryId` VARCHAR(80) NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `status` VARCHAR(16) NOT NULL,
    `errorCode` VARCHAR(64) NULL,
    `errorMessage` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `SyncOperation_userId_entryId_key`(`userId`, `entryId`),
    INDEX `SyncOperation_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SyncRevision` (
    `id` VARCHAR(32) NOT NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SyncOperation` ADD CONSTRAINT `SyncOperation_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
