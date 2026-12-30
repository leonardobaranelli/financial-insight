-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL,
    "rentPrincipal" INTEGER NOT NULL,
    "dailyRateBps" INTEGER NOT NULL,
    "graceDays" INTEGER NOT NULL,
    "debtStart" DATE NOT NULL,
    "horizonEnd" DATE NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
    "personAName" TEXT NOT NULL,
    "personBName" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FixedCharge" (
    "id" TEXT NOT NULL,
    "settingsId" INTEGER NOT NULL DEFAULT 1,
    "label" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FixedCharge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtraCharge" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExtraCharge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettledMonth" (
    "month" TEXT NOT NULL,
    "settledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettledMonth_pkey" PRIMARY KEY ("month")
);

-- AddForeignKey
ALTER TABLE "FixedCharge" ADD CONSTRAINT "FixedCharge_settingsId_fkey" FOREIGN KEY ("settingsId") REFERENCES "Settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
