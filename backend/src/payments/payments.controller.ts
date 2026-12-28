import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreditsService } from '../credits/credits.service';
import { CreateOrderDto } from './payments.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Credits and payments')
@Controller('payments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PaymentsController {
  constructor(private payments: PaymentsService, private credits: CreditsService) {}

  @Get('credits')
  balance(@Request() req) {
    return this.credits.status(req.user.userId);
  }

  @Get('credits/history')
  history(@Request() req) {
    return this.credits.history(req.user.userId);
  }

  @Get('shop')
  shop() {
    return this.payments.shop();
  }

  @Get('my')
  mine(@Request() req) {
    return this.payments.mine(req.user.userId);
  }

  @Post()
  order(@Request() req, @Body() body: CreateOrderDto) {
    return this.payments.order(req.user.userId, body.packId);
  }

  @Post(':id/cancel')
  cancel(@Request() req, @Param('id', ParseUUIDPipe) id: string) {
    return this.payments.cancel(id, req.user.userId);
  }
}
