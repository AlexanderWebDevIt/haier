import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  getInfo() {
    return {
      name: 'Haier API',
      version: '0.1.0',
      docs: 'Appointment booking for a hairdresser',
    };
  }
}
