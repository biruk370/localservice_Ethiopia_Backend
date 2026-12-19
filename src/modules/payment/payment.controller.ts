
import { Controller, Get, Param, Post, Query, Req, UseGuards,Res } from '@nestjs/common';
import { PaymentsService } from './payment.service';
import { Public } from '../../common/decorators/public.decorator';
import { AdminGuard } from '../../common/guards/roles.guard';
import type { Response } from 'express';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('bookings/:bookingId/initialize')
  initialize(@Param('bookingId') bookingId: string, @Req() req: any) {
    return this.paymentsService.initializeForBooking(bookingId, req.user.id);
  }

  @Get('verify/:txRef')
  verify(@Param('txRef') txRef: string) {
    return this.paymentsService.verifyTransaction(txRef);
  }

  @Public()
  @Post('webhook')
  async webhook(@Req() req: any) {
    const txRef = req.body?.tx_ref;
    if (txRef) {
      await this.paymentsService.verifyTransaction(txRef);
    }
    return { received: true };
  }
  @Public()
  @Get('return')
  async paymentReturn(
    @Query() query: Record<string, string | undefined>,
    @Res() res: Response,
  ) {
    const txRef = query.trx_ref || query.tx_ref || query.txRef || '';
    let status = 'pending';

    if (txRef) {
      try {
        const verified = await this.paymentsService.verifyTransaction(txRef);
      status = String(verified?.payment?.status ?? 'pending');
      } catch (err) {
        console.error('Chapa return verify error:', err);
      }
    }

    const isPaid = status === 'paid';
    res
      .status(200)
      .type('html')
      .send(`<!doctype html>
<html lang="am">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>LocalService Payment</title>
  <style>
    body { font-family: system-ui, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#f4f7f6; padding:20px; }
    .card { background:#fff; border-radius:16px; padding:28px 24px; max-width:380px; width:100%; text-align:center; box-shadow:0 8px 24px rgba(0,0,0,0.08); }
    .icon { font-size:44px; margin-bottom:12px; }
    h2 { margin:0 0 10px; color:#111827; font-size:20px; }
    p { margin:0; color:#4b5563; line-height:1.6; font-size:15px; }
    .ref { margin-top:14px; font-size:12px; color:#6b7280; word-break:break-all; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${isPaid ? '✅' : '⏳'}</div>
    <h2>${isPaid ? 'ክፍያዎ ተረጋግጧል!' : 'ክፍያዎን ጨርሰዋል!'}</h2>
    <p>ወደ <strong>LocalService</strong> መተግበሪያ ተመልሰው መከፈሉን ያረጋግጡ።</p>
    ${txRef ? `<div class="ref">Ref: ${txRef}</div>` : ''}
  </div>
</body>
</html>`);
  }


  @Get('mine')
  mine(@Req() req: any) {
    return this.paymentsService.getMyPayments(req.user.id);
  }

  @UseGuards(AdminGuard)
  @Get('admin/all')
  allForAdmin() {
    return this.paymentsService.getAllPayments();
  }
}