import { config } from 'dotenv';
config({ path: '.env', override: true });

import { PrismaClient, Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const week: Prisma.WorkScheduleCreateManyInput[] = [
  { dayOfWeek: 0, startTime: '09:00', endTime: '18:00', isWorking: true, breakStart: '13:00', breakEnd: '14:00' },
  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isWorking: true, breakStart: '13:00', breakEnd: '14:00' },
  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isWorking: true, breakStart: '13:00', breakEnd: '14:00' },
  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isWorking: true, breakStart: '13:00', breakEnd: '14:00' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isWorking: true, breakStart: '13:00', breakEnd: '14:00' },
  { dayOfWeek: 5, startTime: '10:00', endTime: '16:00', isWorking: true, breakStart: null, breakEnd: null },
  { dayOfWeek: 6, isWorking: false },
];

async function main() {
  const masterPassword = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email: 'master@haier.local' },
    update: {},
    create: {
      email: 'master@haier.local',
      name: 'Анна Смирнова',
      phone: '+7 (900) 123-45-67',
      passwordHash: masterPassword,
    },
  });

  const services: Prisma.ServiceCreateManyInput[] = [
    { name: 'Стрижка', durationMin: 60, price: 2500, color: '#7c6fde', sortOrder: 1 },
    { name: 'Окрашивание', durationMin: 180, price: 5500, color: '#e57373', sortOrder: 2 },
    { name: 'Укладка', durationMin: 45, price: 1500, color: '#4db6ac', sortOrder: 3 },
    { name: 'Уход за волосами', durationMin: 90, price: 3000, color: '#ffb74d', sortOrder: 4 },
    { name: 'Причёска на свадьбу', durationMin: 120, price: 5000, color: '#f06292', sortOrder: 5 },
  ];

  if ((await prisma.service.count()) === 0) {
    await prisma.service.createMany({ data: services });
  }

  await prisma.workSchedule.deleteMany();
  await prisma.workSchedule.createMany({ data: week });

  await prisma.setting.upsert({
    where: { key: 'master_name' },
    update: {},
    create: { key: 'master_name', value: 'Анна Смирнова' },
  });

  console.log('Seed завершён: мастер, услуги, график работы созданы.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
