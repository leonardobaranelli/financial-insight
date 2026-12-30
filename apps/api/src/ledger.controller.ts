import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AccessGuard } from './access.guard';
import { CreateExtraDto, UpdateSettingsDto } from './dto';
import { LedgerService } from './ledger.service';

@Controller()
@UseGuards(AccessGuard)
export class LedgerController {
  constructor(private readonly ledger: LedgerService) {}

  @Get('bootstrap')
  bootstrap() {
    return this.ledger.bootstrap();
  }

  @Get('projection')
  projection(@Query('date') date = '') {
    return this.ledger.projection(date);
  }

  @Put('settings')
  updateSettings(@Body() body: UpdateSettingsDto) {
    return this.ledger.updateSettings(body);
  }

  @Post('extras')
  addExtra(@Body() body: CreateExtraDto) {
    return this.ledger.addExtra(body);
  }

  @Delete('extras/:id')
  @HttpCode(204)
  async removeExtra(@Param('id') id: string) {
    await this.ledger.removeExtra(id);
  }

  @Post('months/:month/settle')
  settleMonth(@Param('month') month: string) {
    return this.ledger.setMonthSettled(month, true).then((settledMonths) => ({ settledMonths }));
  }

  @Delete('months/:month/settle')
  unsettleMonth(@Param('month') month: string) {
    return this.ledger.setMonthSettled(month, false).then((settledMonths) => ({ settledMonths }));
  }
}
