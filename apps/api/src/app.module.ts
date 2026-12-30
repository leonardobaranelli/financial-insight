import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { HealthController } from './health.controller';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';
import { NoStoreInterceptor } from './no-store.interceptor';
import { PrismaService } from './prisma.service';

@Module({
  controllers: [HealthController, LedgerController],
  providers: [
    PrismaService,
    LedgerService,
    { provide: APP_INTERCEPTOR, useClass: NoStoreInterceptor },
  ],
})
export class AppModule {}
