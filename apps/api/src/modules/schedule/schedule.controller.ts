import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { ScheduleService } from './schedule.service';
import { TimeOffDto, UpsertWorkScheduleDto } from './dto/schedule.dto';
import {
  AvailableQueryDto,
  AvailableRangeQueryDto,
} from './dto/available-query.dto';

@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  // ===== График работы (мастер) =====
  @Get('work')
  findAllSchedules() {
    return this.scheduleService.findAllSchedules();
  }

  @Put('work')
  upsertSchedule(@Body() dto: UpsertWorkScheduleDto) {
    return this.scheduleService.upsertSchedule(dto);
  }

  // ===== Выходные =====
  @Get('off')
  findTimeOff(@Query('from') from?: string, @Query('to') to?: string) {
    return this.scheduleService.findTimeOff(from, to);
  }

  @Post('off')
  createTimeOff(@Body() dto: TimeOffDto) {
    return this.scheduleService.createTimeOff(dto);
  }

  @Patch('off/:id')
  updateTimeOff(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TimeOffDto,
  ) {
    return this.scheduleService.updateTimeOff(id, dto);
  }

  @Delete('off/:id')
  removeTimeOff(@Param('id', ParseIntPipe) id: number) {
    return this.scheduleService.removeTimeOff(id);
  }

  // ===== Свободные слоты (публично) =====
  @Public()
  @Get('available')
  getAvailableSlots(@Query() query: AvailableQueryDto) {
    return this.scheduleService.getAvailableSlots(query.date, query.serviceId);
  }

  @Public()
  @Get('available-range')
  getAvailableRange(@Query() query: AvailableRangeQueryDto) {
    return this.scheduleService.getAvailableRange(
      query.from,
      query.to,
      query.serviceId,
    );
  }
}
