import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { ServicesModule } from './modules/services/services.module';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { ClientsModule } from './modules/clients/clients.module';
import { WorksModule } from './modules/works/works.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ServicesModule,
    ScheduleModule,
    BookingsModule,
    ClientsModule,
    WorksModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
