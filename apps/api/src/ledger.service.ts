import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import {
  monthStart,
  parseISODate,
  project,
  todayInTimeZone,
  type ExtraItem,
  type Projection,
  type RentSettings,
} from '@fi/domain';
import { CreateExtraDto, UpdateSettingsDto } from './dto';
import { PrismaService } from './prisma.service';

const SETTINGS_ID = 1;
const EXTRA_LIMIT = 200;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,80}$/;

export type Bootstrap = {
  today: string;
  settings: RentSettings;
  extras: ExtraItem[];
  settledMonths: string[];
};

@Injectable()
export class LedgerService {
  private seeded: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async bootstrap(): Promise<Bootstrap> {
    const settings = await this.readSettings();
    const [extras, settled] = await Promise.all([
      this.prisma.extraCharge.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.settledMonth.findMany({ orderBy: { month: 'asc' } }),
    ]);

    return {
      today: todayInTimeZone(settings.timeZone),
      settings,
      extras: extras.map((extra) => ({ id: extra.id, label: extra.label, amount: extra.amount })),
      settledMonths: settled.map((entry) => entry.month),
    };
  }

  async updateSettings(input: UpdateSettingsDto): Promise<RentSettings> {
    await this.ensureSeed();
    const debtStartIso = monthStart(this.ensureIso(input.debtStart));
    const horizonIso = this.ensureIso(input.horizonEnd);
    if (horizonIso < debtStartIso) {
      throw new BadRequestException({ code: 'INVALID_RANGE' });
    }

    const charges = this.normalizeCharges(input.fixedCharges);
    await this.prisma.$transaction(async (tx) => {
      await tx.settings.update({
        where: { id: SETTINGS_ID },
        data: {
          rentPrincipal: input.rentPrincipal,
          dailyRateBps: input.dailyRateBps,
          graceDays: input.graceDays,
          debtStart: this.utcDate(debtStartIso),
          horizonEnd: this.utcDate(horizonIso),
          personAName: input.personAName,
          personBName: input.personBName,
        },
      });
      await tx.fixedCharge.deleteMany({ where: { settingsId: SETTINGS_ID } });
      if (charges.length > 0) {
        await tx.fixedCharge.createMany({ data: charges });
      }
    });

    return this.readSettings();
  }

  async addExtra(input: CreateExtraDto): Promise<ExtraItem> {
    await this.ensureSeed();
    const count = await this.prisma.extraCharge.count();
    if (count >= EXTRA_LIMIT) {
      throw new BadRequestException({ code: 'LIMIT' });
    }

    const created = await this.prisma.extraCharge.create({
      data: {
        id: randomUUID(),
        label: input.label,
        amount: input.amount,
      },
    });

    return { id: created.id, label: created.label, amount: created.amount };
  }

  async removeExtra(id: string): Promise<void> {
    const result = await this.prisma.extraCharge.deleteMany({ where: { id } });
    if (result.count === 0) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
  }

  async setMonthSettled(month: string, settled: boolean): Promise<string[]> {
    this.assertMonth(month);
    const settings = await this.readSettings();
    const first = settings.debtStart.slice(0, 7);
    const last = settings.horizonEnd.slice(0, 7);
    if (month < first || month > last) {
      throw new BadRequestException({ code: 'MONTH_OUT_OF_RANGE' });
    }

    if (settled) {
      await this.prisma.settledMonth.upsert({
        where: { month },
        update: {},
        create: { month },
      });
    } else {
      await this.prisma.settledMonth.deleteMany({ where: { month } });
    }

    const rows = await this.prisma.settledMonth.findMany({ orderBy: { month: 'asc' } });
    return rows.map((entry) => entry.month);
  }

  async projection(date: string): Promise<Projection> {
    this.ensureIso(date);
    const data = await this.bootstrap();
    return project({
      settings: data.settings,
      extras: data.extras,
      settledMonths: data.settledMonths,
      date,
    });
  }

  private async readSettings(): Promise<RentSettings> {
    await this.ensureSeed();
    const row = await this.prisma.settings.findUnique({
      where: { id: SETTINGS_ID },
      include: { fixedCharges: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!row) {
      throw new Error('Settings were not seeded');
    }

    return {
      rentPrincipal: row.rentPrincipal,
      dailyRateBps: row.dailyRateBps,
      graceDays: row.graceDays,
      debtStart: row.debtStart.toISOString().slice(0, 10),
      horizonEnd: row.horizonEnd.toISOString().slice(0, 10),
      timeZone: row.timeZone,
      personAName: row.personAName,
      personBName: row.personBName,
      fixedCharges: row.fixedCharges.map((charge) => ({
        id: charge.id,
        label: charge.label,
        amount: charge.amount,
      })),
    };
  }

  private ensureSeed(): Promise<void> {
    if (!this.seeded) {
      this.seeded = this.seed().catch((error: unknown) => {
        this.seeded = null;
        throw error;
      });
    }
    return this.seeded;
  }

  private async seed(): Promise<void> {
    try {
      await this.prisma.settings.upsert({
        where: { id: SETTINGS_ID },
        update: {},
        create: {
          id: SETTINGS_ID,
          rentPrincipal: 371_994,
          dailyRateBps: 200,
          graceDays: 10,
          debtStart: new Date('2026-12-01T00:00:00.000Z'),
          horizonEnd: new Date('2027-02-28T00:00:00.000Z'),
          timeZone: 'America/Argentina/Buenos_Aires',
          personAName: 'Persona 1',
          personBName: 'Persona 2',
          fixedCharges: {
            create: [
              {
                id: 'water-municipal',
                label: 'Agua y municipal',
                amount: 52_127,
                sortOrder: 0,
              },
            ],
          },
        },
      });
    } catch (error) {
      if (!this.isUniqueConflict(error)) throw error;
    }
  }

  private normalizeCharges(charges: UpdateSettingsDto['fixedCharges']): Prisma.FixedChargeCreateManyInput[] {
    const ids = new Set<string>();
    return charges.map((charge, index) => {
      const label = charge.label.trim();
      if (!label) {
        throw new BadRequestException({ code: 'INVALID_LABEL' });
      }

      const id = charge.id && ID_PATTERN.test(charge.id) ? charge.id : randomUUID();
      if (ids.has(id)) {
        throw new BadRequestException({ code: 'DUPLICATE' });
      }
      ids.add(id);

      return {
        id,
        settingsId: SETTINGS_ID,
        label,
        amount: charge.amount,
        sortOrder: index,
      };
    });
  }

  private assertMonth(month: string): void {
    if (!MONTH_PATTERN.test(month)) {
      throw new BadRequestException({ code: 'INVALID_MONTH' });
    }
  }

  private ensureIso(iso: string): string {
    try {
      parseISODate(iso);
    } catch {
      throw new BadRequestException({ code: 'INVALID_DATE' });
    }
    return iso;
  }

  private utcDate(iso: string): Date {
    return new Date(`${iso}T00:00:00.000Z`);
  }

  private isUniqueConflict(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
  }
}
