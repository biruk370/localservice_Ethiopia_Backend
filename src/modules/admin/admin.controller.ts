import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../../common/guards/roles.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Patch('users/:id/suspend')
  setSuspended(@Param('id') id: string, @Body('isSuspended') isSuspended: boolean) {
    return this.adminService.setSuspended(id, isSuspended);
  }

  @Get('users')
  getUsers(@Query('search') search?: string) {
    return this.adminService.getUsers(search);
  }

  @Patch('users/:id/verify')
  setVerified(@Param('id') id: string, @Body('isVerified') isVerified: boolean) {
    return this.adminService.setVerified(id, isVerified);
  }

  @Get('requests')
  getRequests() {
    return this.adminService.getRequests();
  }

  @Get('bookings')
  getBookings() {
    return this.adminService.getBookings();
  }

  @Post('categories')
  createCategory(@Body() body: {
    id: string;
    name: string;
    description: string;
    iconKey: string;
    typicalStartingPriceEtb: number;
  }) {
    return this.adminService.createCategory(body);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() body: Partial<{
      name: string;
      description: string;
      iconKey: string;
      typicalStartingPriceEtb: number;
    }>,
  ) {
    return this.adminService.updateCategory(id, body);
  }

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.adminService.deleteCategory(id);
  }
}
